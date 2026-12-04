import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { PracticeCalendar, type PracticeDay } from '../components/PracticeCalendar'
import { Page, Spinner } from '../components/ui'
import { useParcours } from '../lib/parcours'

export default function Pratique() {
  const { t, session } = useAuth()
  const [logs, setLogs] = useState<PracticeDay[] | null>(null)
  const parcours = useParcours(session?.user.id)
  useEffect(() => {
    if (!session) return
    supabase.from('practice_logs').select('day,moment').eq('user_id', session.user.id)
      .then(({ data }) => setLogs((data as PracticeDay[]) ?? []))
  }, [session])
  if (!logs) return <Spinner />
  return (
    <Page title={t('pratique.title')}>
      <p className="font-poesie text-xl italic leading-relaxed opacity-80">{t('pratique.intro')}</p>
      <PracticeCalendar logs={logs} meditations={parcours.jours.map((j) => j.day)} manques={parcours.etat.manques} />
    </Page>
  )
}
