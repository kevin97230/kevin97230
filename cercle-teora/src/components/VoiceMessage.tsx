import { useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatDuration } from '../lib/dates'

/** Lecture d'un vocal de L'Écoute (lien signé de 10 minutes, bucket privé) */
export function VoiceMessage({ path, duration }: { path: string; duration: number | null }) {
  const ref = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [err, setErr] = useState(false)

  const toggle = async () => {
    const a = ref.current!
    if (playing) { a.pause(); return }
    if (!loaded) {
      const { data, error } = await supabase.storage.from('voice').createSignedUrl(path, 600)
      if (error || !data) { setErr(true); return }
      a.src = data.signedUrl
      setLoaded(true)
    }
    try { await a.play() } catch { setErr(true) }
  }

  return (
    <div className="flex items-center gap-3 no-select" onContextMenu={(e) => e.preventDefault()}>
      <audio ref={ref} preload="none" controlsList="nodownload"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
      <button type="button" onClick={toggle}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-eau-400 text-white dark:bg-eau-600"
        aria-label={playing ? 'Pause' : 'Écouter le vocal'}>
        {playing ? '❚❚' : '▶'}
      </button>
      <span className="text-sm opacity-80">🎙 {duration ? formatDuration(duration) : 'Vocal'}</span>
      {err && <span className="text-xs text-rose-600">indisponible</span>}
    </div>
  )
}
