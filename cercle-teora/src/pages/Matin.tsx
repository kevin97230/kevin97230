import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { useToday } from '../lib/daily'
import { formatDay } from '../lib/dates'
import { AudioPlayer } from '../components/AudioPlayer'
import { CielCard } from '../components/CielDuJour'
import { PoemeDuJour } from '../components/PoemeDuJour'
import { Empty, MedicalNotice, Page, Spinner } from '../components/ui'

export default function Matin() {
  const { t, profile, session } = useAuth()
  const { day, schedule, done, loading, markPractice } = useToday()
  const [answer, setAnswer] = useState('')
  const [savedAnswer, setSavedAnswer] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    supabase.from('journal_entries').select('answer').eq('day', day).maybeSingle()
      .then(({ data }) => { if (data) { setAnswer(data.answer); setSavedAnswer(data.answer) } })
  }, [day])

  const saveJournal = async () => {
    if (!session) return
    setSaving(true)
    const { error } = await supabase.from('journal_entries').upsert(
      { user_id: session.user.id, day, question: schedule?.question ?? '', answer },
      { onConflict: 'user_id,day' },
    )
    setSaving(false)
    if (!error) setSavedAnswer(answer)
  }

  if (loading) return <Spinner />
  const poem = schedule?.morning

  return (
    <Page eyebrow={formatDay(day)} title={`${t('matin.hello')}${profile?.display_name ? ', ' + profile.display_name : ''}`}>
      <section className="card">
        <p className="eyebrow mb-3">{t('matin.poem')}</p>
        {poem ? (
          <>
            <h2 className="mb-4 text-3xl">{poem.title}</h2>
            <p className="poem mb-5">{poem.body}</p>
            {poem.audio_id && <AudioPlayer audioId={poem.audio_id} title={poem.title} duration={poem.audio?.duration_seconds} compact />}
          </>
        ) : <Empty>{t('matin.empty')}</Empty>}
      </section>

      <PoemeDuJour moment="matin" />

      <CielCard />

      {schedule?.question && (
        <section className="card">
          <p className="eyebrow mb-3">{t('matin.question')}</p>
          <p className="mb-4 font-poesie text-2xl leading-snug">{schedule.question}</p>
          <textarea className="input min-h-[140px] resize-y" placeholder={t('matin.journal_placeholder')}
            value={answer} onChange={(e) => setAnswer(e.target.value)} />
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-xs opacity-70">🔒 {t('matin.journal_hint')}</p>
            <button className="btn-soft shrink-0" onClick={saveJournal} disabled={saving || answer === savedAnswer || !answer.trim()}>
              {answer === savedAnswer && answer ? '✓ ' + t('common.saved') : t('matin.save')}
            </button>
          </div>
        </section>
      )}

      <div className="text-center">
        {done.matin
          ? <p className="font-poesie text-xl italic text-eau-700 dark:text-eau-200">{t('matin.practiced_done')}</p>
          : <button className="btn-primary px-10" onClick={() => markPractice('matin')}>{t('matin.practiced')}</button>}
        <p className="mt-4"><Link to="/journal" className="text-sm underline opacity-70">{t('matin.journal_link')}</Link></p>
      </div>

      <MedicalNotice />
    </Page>
  )
}
