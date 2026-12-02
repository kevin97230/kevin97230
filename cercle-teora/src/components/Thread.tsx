import { useState, type FormEvent } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { formatDateTime } from '../lib/dates'
import { useThread } from '../lib/ecoute'
import { VoiceMessage } from './VoiceMessage'
import { VoiceRecorder } from './VoiceRecorder'
import { ErrorText, Spinner } from './ui'

export function Thread({ memberId, asGuide, emptyText }: { memberId: string; asGuide: boolean; emptyText: string }) {
  const { t } = useAuth()
  const { messages, sending, sendText, sendVoice, bottom } = useThread(memberId, asGuide)
  const [text, setText] = useState('')
  const [recording, setRecording] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    setError('')
    try { await sendText(text); setText('') } catch { setError(t('common.error')) }
  }

  if (!messages) return <Spinner />

  return (
    <div className="space-y-4">
      {messages.length === 0 && <p className="py-6 text-center font-poesie text-xl italic opacity-70">{emptyText}</p>}
      <ul className="space-y-3">
        {messages.map((m) => {
          const mine = m.from_guide === asGuide
          return (
            <li key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-3xl px-4 py-3 ${mine ? 'rounded-br-lg bg-eau-500 text-white dark:bg-eau-700' : 'rounded-bl-lg bg-white dark:bg-nuit-800'}`}>
                {m.body && <p className="whitespace-pre-line leading-relaxed">{m.body}</p>}
                {m.audio_path && <VoiceMessage path={m.audio_path} duration={m.duration_seconds} />}
                <p className={`mt-1 text-[11px] ${mine ? 'text-white/70' : 'opacity-50'}`}>
                  {m.from_guide ? t('ecoute.guide') : asGuide ? 'Membre' : t('ecoute.you')} · {formatDateTime(m.created_at)}
                  {mine && m.read_at ? ' · lu' : ''}
                </p>
              </div>
            </li>
          )
        })}
      </ul>
      <div ref={bottom} />

      {recording ? (
        <VoiceRecorder sending={sending} onCancel={() => setRecording(false)}
          onSend={async (r) => {
            setError('')
            try { await sendVoice(r); setRecording(false) } catch { setError(t('common.error')) }
          }} />
      ) : (
        <form onSubmit={submit} className="space-y-2">
          <textarea className="input min-h-[96px]" placeholder={t('ecoute.placeholder')} value={text} onChange={(e) => setText(e.target.value)} />
          <div className="flex gap-2">
            <button type="button" className="btn-ghost flex-1" onClick={() => setRecording(true)}>🎙 Vocal</button>
            <button className="btn-primary flex-1" disabled={sending || !text.trim()}>{t('ecoute.send')}</button>
          </div>
        </form>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  )
}
