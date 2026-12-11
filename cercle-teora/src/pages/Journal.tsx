import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { formatDay } from '../lib/dates'
import { Empty, Page, Spinner } from '../components/ui'
import { chargerFiche, ETAPES, type FicheRow } from '../lib/phrases'

interface Entry { id: string; day: string; question: string; answer: string }

export default function Journal() {
  const { t } = useAuth()
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [fiche, setFiche] = useState<FicheRow | null>(null)
  useEffect(() => {
    chargerFiche().then(setFiche, () => setFiche(null))
    supabase.from('journal_entries').select('id,day,question,answer').order('day', { ascending: false })
      .then(({ data }) => setEntries(data ?? []))
  }, [])
  if (!entries) return <Spinner />
  return (
    <Page title={t('moi.journal')} eyebrow={t('journal.private')}>
      {fiche && (
        <article className="card space-y-3">
          <p className="eyebrow">Semaine 2 · mes phrases de méditation</p>
          {fiche.emotion && <p className="font-poesie text-xl italic opacity-80">{fiche.emotion}</p>}
          <ol className="space-y-2">
            {ETAPES.map((s, i) => fiche[s.cle] ? (
              <li key={s.cle}>
                <p className="text-[11px] uppercase tracking-wider opacity-60">{i + 1}. {s.nom}</p>
                <p className="leading-relaxed">{String(fiche[s.cle])}</p>
              </li>
            ) : null)}
          </ol>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <Link to="/phrases/fiche" className="underline opacity-75">Modifier ma fiche</Link>
            <Link to="/phrases/meditation" className="underline opacity-75">Mode méditation</Link>
          </div>
        </article>
      )}
      {entries.length === 0 && !fiche ? <Empty>{t('journal.empty')}</Empty> : entries.map((e) => (
        <article key={e.id} className="card">
          <p className="eyebrow mb-2">{formatDay(e.day)}</p>
          {e.question && <p className="mb-3 font-poesie text-xl italic opacity-80">{e.question}</p>}
          <p className="whitespace-pre-line leading-relaxed">{e.answer}</p>
        </article>
      ))}
    </Page>
  )
}
