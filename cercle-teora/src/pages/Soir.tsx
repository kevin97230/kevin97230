import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { useToday } from '../lib/daily'
import { AudioPlayer } from '../components/AudioPlayer'
import { PoemeDuJour } from '../components/PoemeDuJour'
import { Empty, Page, Spinner } from '../components/ui'

export default function Soir() {
  const { t } = useAuth()
  const { schedule, done, loading, markPractice } = useToday()
  const [veillee, setVeillee] = useState<number | null>(null)

  const loadVeillee = async () => {
    const { data } = await supabase.rpc('veillee_count')
    setVeillee(typeof data === 'number' ? data : null)
  }
  useEffect(() => {
    void loadVeillee()
    const id = window.setInterval(loadVeillee, 60_000)
    return () => window.clearInterval(id)
  }, [])

  const close = async () => { await markPractice('soir'); await loadVeillee() }

  if (loading) return <Spinner />
  const ritual = schedule?.evening

  return (
    <Page eyebrow={t('soir.steps')} title={t('soir.hello')}>
      <section className="card">
        <p className="eyebrow mb-3">{t('soir.ritual')}</p>
        {ritual ? (
          <>
            <h2 className="mb-3 text-3xl">{ritual.title}</h2>
            {ritual.body && <p className="poem mb-5 !text-lg opacity-90">{ritual.body}</p>}
            {ritual.audio_id && <AudioPlayer audioId={ritual.audio_id} title={ritual.title} duration={ritual.audio?.duration_seconds} />}
          </>
        ) : <Empty>{t('soir.empty')}</Empty>}
      </section>

      <PoemeDuJour moment="soir" />

      <div className="pt-2 text-center">
        {done.soir
          ? <p className="font-poesie text-2xl italic text-eau-200">{t('soir.closed_done')}</p>
          : <button className="btn-primary px-10" onClick={close}>{t('soir.closed')}</button>}
      </div>

      {veillee !== null && veillee > 0 && (
        <p className="pt-6 text-center font-poesie text-lg italic text-eau-100/60" aria-live="polite">
          ✦ {veillee === 1 ? '1 membre du cercle a fermé sa journée ce soir' : `${veillee} membres du cercle ont fermé leur journée ce soir`}
        </p>
      )}
    </Page>
  )
}
