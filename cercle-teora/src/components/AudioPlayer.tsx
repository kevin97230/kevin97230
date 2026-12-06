import { useCallback, useEffect, useRef, useState } from 'react'
import { callFunction, supabase } from '../lib/supabase'
import { getDeviceId } from '../lib/device'
import { formatDuration } from '../lib/dates'
import { useAuth } from '../auth/AuthProvider'
import { APP_NAME } from '../config'

interface Props {
  audioId: string
  title: string
  artist?: string
  /** Durée connue (secondes), pour l'affichage avant chargement */
  duration?: number | null
  compact?: boolean
  /** Appelé quand l'écoute arrive à la fin (validation de la méditation du jour) */
  onEnded?: () => void
}

interface SignedAudio { url: string; expires_in: number }

/**
 * Lecteur protégé :
 *  - lien signé de courte durée demandé au serveur à chaque écoute (journalisée)
 *  - aucune option de téléchargement, clic droit désactivé
 *  - reprise là où le membre s'était arrêté
 *  - lecture écran verrouillé + commandes système (Media Session API)
 *  - si le lien expire en cours d'écoute, il est renouvelé et la lecture reprend
 */
export function AudioPlayer({ audioId, title, artist, duration, compact, onEnded: onFinished }: Props) {
  const { session, t } = useAuth()
  const audioRef = useRef<HTMLAudioElement>(null)
  const [loaded, setLoaded] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [time, setTime] = useState(0)
  const [total, setTotal] = useState(duration ?? 0)
  const [savedPos, setSavedPos] = useState(0)
  const lastSaved = useRef(0)
  const retries = useRef(0)
  const ended = useRef(false)
  // Écoute arrivée au bout : certains téléphones s'arrêtent une ou deux secondes avant la fin
  // sans émettre « ended ». On considère l'écoute terminée à 5 s de la fin.
  const complete = useRef(false)
  const finished = useRef(onFinished)
  useEffect(() => { finished.current = onFinished }, [onFinished])

  // Position mémorisée
  useEffect(() => {
    if (!session) return
    supabase.from('playback_progress').select('position_seconds').eq('audio_id', audioId).maybeSingle()
      .then(({ data }) => {
        const pos = data ? Number(data.position_seconds) : 0
        // Une écoute terminée (ou presque) repart du début
        setSavedPos(duration && pos >= duration - 15 ? 0 : pos)
      })
  }, [audioId, session])

  const saveProgress = useCallback(async (pos: number) => {
    if (!session) return
    lastSaved.current = pos
    await supabase.from('playback_progress').upsert({
      user_id: session.user.id, audio_id: audioId, position_seconds: Math.floor(pos), updated_at: new Date().toISOString(),
    })
  }, [audioId, session])

  const fetchUrl = useCallback(async () => {
    const data = await callFunction<SignedAudio>('audio-url', { audio_id: audioId, device_id: getDeviceId() })
    return data.url
  }, [audioId])

  const setupMediaSession = useCallback(() => {
    if (!('mediaSession' in navigator)) return
    const a = audioRef.current!
    navigator.mediaSession.metadata = new MediaMetadata({
      title, artist: artist ?? APP_NAME, album: 'Centre TEORA',
      artwork: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    })
    navigator.mediaSession.setActionHandler('play', () => { void a.play() })
    navigator.mediaSession.setActionHandler('pause', () => a.pause())
    navigator.mediaSession.setActionHandler('seekbackward', () => { a.currentTime = Math.max(0, a.currentTime - 15) })
    navigator.mediaSession.setActionHandler('seekforward', () => { a.currentTime = Math.min(a.duration || Infinity, a.currentTime + 15) })
    try {
      navigator.mediaSession.setActionHandler('seekto', (d) => { if (d.seekTime != null) a.currentTime = d.seekTime })
    } catch { /* non supporté */ }
  }, [title, artist])

  const start = useCallback(async (fromPos?: number) => {
    const a = audioRef.current
    if (!a) return
    setBusy(true); setError(false)
    try {
      if (!loaded) {
        a.src = await fetchUrl()
        setLoaded(true)
        const pos = fromPos ?? savedPos
        // Reprise : on lance la lecture tout de suite (c'est elle qui charge le fichier,
        // le lecteur ne précharge rien) et on se place à la position dès que la durée est connue.
        // Une position à moins de 15 s de la fin n'est pas reprise : on recommence au début.
        if (pos > 5) {
          a.addEventListener('loadedmetadata', () => {
            if (!isFinite(a.duration) || pos < a.duration - 15) a.currentTime = pos
          }, { once: true })
        }
      }
      ended.current = false
      setupMediaSession()
      await a.play()
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }, [loaded, fetchUrl, savedPos, setupMediaSession])

  // Lien expiré ou réseau coupé : on renouvelle le lien et on reprend au même endroit
  const onError = useCallback(async () => {
    const a = audioRef.current
    if (!a || !loaded) return
    if (retries.current >= 3) { setError(true); setPlaying(false); return }
    retries.current += 1
    const pos = a.currentTime || lastSaved.current
    const wasPlaying = !a.paused || playing
    try {
      a.src = await fetchUrl()
      a.addEventListener('loadedmetadata', () => { a.currentTime = pos; if (wasPlaying) void a.play() }, { once: true })
    } catch {
      setError(true)
    }
  }, [loaded, fetchUrl, playing])

  useEffect(() => {
    const a = audioRef.current
    if (!a) return
    const onTime = () => {
      setTime(a.currentTime)
      const d = isFinite(a.duration) && a.duration > 0 ? a.duration : (duration ?? 0)
      if (d > 30 && !complete.current && a.currentTime >= d - 5) { complete.current = true; void saveProgress(0); setSavedPos(0); finished.current?.() }
      if (complete.current) return
      if (!a.ended && Math.abs(a.currentTime - lastSaved.current) >= 10) void saveProgress(a.currentTime)
      if ('mediaSession' in navigator && a.duration && isFinite(a.duration)) {
        try { navigator.mediaSession.setPositionState({ duration: a.duration, position: a.currentTime, playbackRate: a.playbackRate }) } catch { /* rien */ }
      }
    }
    const onPlay = () => {
      setPlaying(true); retries.current = 0
      const d = isFinite(a.duration) && a.duration > 0 ? a.duration : (duration ?? 0)
      if (!d || a.currentTime < d - 5) complete.current = false
    }
    const onPause = () => { setPlaying(false); if (!a.ended && !complete.current) void saveProgress(a.currentTime) }
    const onMeta = () => { if (isFinite(a.duration)) setTotal(a.duration) }
    const onEnded = () => {
      ended.current = true; setPlaying(false); void saveProgress(0); setSavedPos(0)
      if (!complete.current) { complete.current = true; finished.current?.() }
    }
    a.addEventListener('timeupdate', onTime)
    a.addEventListener('play', onPlay)
    a.addEventListener('pause', onPause)
    a.addEventListener('loadedmetadata', onMeta)
    a.addEventListener('ended', onEnded)
    a.addEventListener('error', onError)
    return () => {
      a.removeEventListener('timeupdate', onTime)
      a.removeEventListener('play', onPlay)
      a.removeEventListener('pause', onPause)
      a.removeEventListener('loadedmetadata', onMeta)
      a.removeEventListener('ended', onEnded)
      a.removeEventListener('error', onError)
    }
  }, [saveProgress, onError, duration])

  // En quittant l'écran : on garde la position
  useEffect(() => () => {
    const a = audioRef.current
    if (a && a.currentTime > 0 && !ended.current && !complete.current) void saveProgress(a.currentTime)
  }, [saveProgress])

  const toggle = () => {
    const a = audioRef.current
    if (!a) return
    if (playing) a.pause()
    else void start()
  }
  const skip = (d: number) => {
    const a = audioRef.current
    if (!a || !loaded) return
    a.currentTime = Math.max(0, Math.min((a.duration || Infinity), a.currentTime + d))
  }
  const seek = (v: number) => {
    const a = audioRef.current
    if (!a || !loaded) { setSavedPos(v); setTime(v); return }
    a.currentTime = v
  }

  const shown = loaded ? time : savedPos

  return (
    <div className="no-select rounded-3xl bg-eau-50 p-4 dark:bg-nuit-800" onContextMenu={(e) => e.preventDefault()}>
      {/* Aucun contrôle natif : pas de menu de téléchargement */}
      <audio
        ref={audioRef}
        preload="none"
        controlsList="nodownload noplaybackrate"
        onContextMenu={(e) => e.preventDefault()}
      />
      <div className="flex items-center gap-3">
        {!compact && (
          <button type="button" onClick={() => skip(-15)} aria-label={t('player.back15')}
            className="rounded-full p-2 text-eau-700 disabled:opacity-30 dark:text-eau-200" disabled={!loaded}>
            <span className="text-sm">−15</span>
          </button>
        )}
        <button
          type="button" onClick={toggle} disabled={busy}
          aria-label={playing ? t('player.pause') : t('player.play')}
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-eau-400 text-white shadow-sm transition active:scale-95 disabled:opacity-60 dark:bg-eau-600"
        >
          {busy ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            : playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        {!compact && (
          <button type="button" onClick={() => skip(15)} aria-label={t('player.fwd15')}
            className="rounded-full p-2 text-eau-700 disabled:opacity-30 dark:text-eau-200" disabled={!loaded}>
            <span className="text-sm">+15</span>
          </button>
        )}
        <div className="min-w-0 flex-1">
          <input
            type="range" min={0} max={Math.max(total, 1)} step={1} value={Math.min(shown, total || shown)}
            onChange={(e) => seek(Number(e.target.value))}
            className="w-full accent-eau-500" aria-label="Position"
          />
          <div className="flex justify-between text-xs text-eau-700/80 dark:text-eau-200/70">
            <span>{formatDuration(shown)}</span>
            <span>{total ? formatDuration(total) : ''}</span>
          </div>
        </div>
      </div>
      {!loaded && savedPos > 5 && (
        <p className="mt-2 text-xs text-eau-700 dark:text-eau-200/80">{t('player.resume')} {formatDuration(savedPos)}</p>
      )}
      {error && <p className="mt-2 text-sm text-rose-700 dark:text-rose-300">{t('player.error')}</p>}
    </div>
  )
}

function PlayIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg>
}
function PauseIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden><rect x="6" y="5" width="4" height="14" rx="1.2" /><rect x="14" y="5" width="4" height="14" rx="1.2" /></svg>
}
