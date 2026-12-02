import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { formatDay } from '../lib/dates'
import { Empty, Page, Spinner } from '../components/ui'

interface Entry { id: string; day: string; question: string; answer: string }

export default function Journal() {
  const { t } = useAuth()
  const [entries, setEntries] = useState<Entry[] | null>(null)
  useEffect(() => {
    supabase.from('journal_entries').select('id,day,question,answer').order('day', { ascending: false })
      .then(({ data }) => setEntries(data ?? []))
  }, [])
  if (!entries) return <Spinner />
  return (
    <Page title={t('moi.journal')} eyebrow={t('journal.private')}>
      {entries.length === 0 ? <Empty>{t('journal.empty')}</Empty> : entries.map((e) => (
        <article key={e.id} className="card">
          <p className="eyebrow mb-2">{formatDay(e.day)}</p>
          {e.question && <p className="mb-3 font-poesie text-xl italic opacity-80">{e.question}</p>}
          <p className="whitespace-pre-line leading-relaxed">{e.answer}</p>
        </article>
      ))}
    </Page>
  )
}
