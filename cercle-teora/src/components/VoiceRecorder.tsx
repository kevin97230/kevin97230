import { useEffect, useRef, useState } from 'react'
import { VOICE_MAX_SECONDS } from '../config'
import { formatDuration } from '../lib/dates'
import { useAuth } from '../auth/AuthProvider'

export interface Recording { blob: Blob; mime: string; ext: string; seconds: number }

function pickMime(): { mime: string; ext: string } {
  const candidates = [
    { mime: 'audio/webm;codecs=opus', ext: 'webm' },
    { mime: 'audio/mp4', ext: 'm4a' },
    { mime: 'audio/webm', ext: 'webm' },
    { mime: 'audio/ogg;codecs=opus', ext: 'ogg' },
  ]
  for (const c of candidates) if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mime)) return c
  return { mime: '', ext: 'm4a' }
}

/** Enregistreur vocal : 3 minutes maximum, écoute avant envoi */
export function VoiceRecorder({ onSend, onCancel, sending }: {
  onSend: (r: Recording) => void | Promise<void>
  onCancel: () => void
  sending?: boolean
}) {
  const { t } = useAuth()
  const [state, setState] = useState<'idle' | 'rec' | 'done' | 'denied'>('idle')
  const [seconds, setSeconds] = useState(0)
  const [rec, setRec] = useState<Recording | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const mr = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const timer = useRef<number | null>(null)
  const startedAt = useRef(0)
  const stream = useRef<MediaStream | null>(null)

  const cleanup = () => {
    if (timer.current) window.clearInterval(timer.current)
    stream.current?.getTracks().forEach((tr) => tr.stop())
  }
  useEffect(() => () => { cleanup(); if (previewUrl) URL.revokeObjectURL(previewUrl) }, [previewUrl])

  const start = async () => {
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
    } catch {
      setState('denied'); return
    }
    const { mime, ext } = pickMime()
    const recorder = new MediaRecorder(stream.current, mime ? { mimeType: mime, audioBitsPerSecond: 48000 } : undefined)
    chunks.current = []
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data) }
    recorder.onstop = () => {
      cleanup()
      const type = recorder.mimeType || mime || 'audio/mp4'
      const blob = new Blob(chunks.current, { type })
      const secs = Math.min(VOICE_MAX_SECONDS, Math.round((Date.now() - startedAt.current) / 1000))
      setRec({ blob, mime: type.split(';')[0], ext: type.includes('mp4') ? 'm4a' : ext, seconds: secs })
      setPreviewUrl(URL.createObjectURL(blob))
      setState('done')
    }
    mr.current = recorder
    startedAt.current = Date.now()
    setSeconds(0)
    recorder.start(1000)
    setState('rec')
    timer.current = window.setInterval(() => {
      const s = Math.round((Date.now() - startedAt.current) / 1000)
      setSeconds(s)
      if (s >= VOICE_MAX_SECONDS) stop()
    }, 250)
  }

  const stop = () => {
    if (mr.current && mr.current.state !== 'inactive') mr.current.stop()
  }

  return (
    <div className="rounded-3xl bg-eau-50 p-4 dark:bg-nuit-800">
      {state === 'denied' && <p className="text-sm text-rose-700 dark:text-rose-300">{t('ecoute.mic_denied')}</p>}
      {state === 'idle' && (
        <button type="button" onClick={start} className="btn-primary w-full">🎙 {t('ecoute.record')}</button>
      )}
      {state === 'rec' && (
        <div className="flex items-center gap-4">
          <span className="h-3 w-3 animate-pulse rounded-full bg-rose-500" aria-hidden />
          <span className="tabular-nums">{formatDuration(seconds)} / {formatDuration(VOICE_MAX_SECONDS)}</span>
          <button type="button" onClick={stop} className="btn-primary ml-auto">{t('ecoute.stop')}</button>
        </div>
      )}
      {state === 'done' && rec && previewUrl && (
        <div className="space-y-3">
          <audio src={previewUrl} controls controlsList="nodownload" className="w-full" />
          <div className="flex gap-2">
            <button type="button" className="btn-ghost flex-1" onClick={() => { setRec(null); setState('idle') }}>{t('ecoute.cancel')}</button>
            <button type="button" className="btn-primary flex-1" disabled={sending} onClick={() => onSend(rec)}>
              {sending ? t('common.loading') : t('ecoute.send_voice')}
            </button>
          </div>
        </div>
      )}
      <div className="mt-2 flex items-center justify-between text-xs text-eau-700/80 dark:text-eau-200/70">
        <span>{t('ecoute.max')}</span>
        {state !== 'rec' && <button type="button" className="underline" onClick={onCancel}>{t('common.cancel')}</button>}
      </div>
    </div>
  )
}
