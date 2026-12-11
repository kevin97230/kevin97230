import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { formatDay } from '../lib/dates'
import { avancement, chargerFiche, ETAPES, lireBrouillon, type FicheRow } from '../lib/phrases'
import { Empty, Page, Spinner } from '../components/ui'

interface Entry { id: string; day: string; question: string; answer: string }

export default function Journal() {
  const { t, session, tu } = useAuth()
  const v = (a: string, b: string) => (tu ? a : b)
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [fiche, setFiche] = useState<FicheRow | null>(null)
  const userId = session?.user.id
  // Phrases gardées sur ce téléphone, fiche pas encore enregistrée
  const gardees = userId ? avancement(lireBrouillon(userId)).gardees : 0

  useEffect(() => {
    supabase.from('journal_entries').select('id,day,question,answer').order('day', { ascending: false })
      .then(({ data }) => setEntries(data ?? []))
    chargerFiche().then(setFiche, () => undefined)
  }, [])
  if (!entries) return <Spinner />
  return (
    <Page title={t('moi.journal')} eyebrow={t('journal.private')}>
      {/* Fiche enregistrée : les phrases de méditation en tête du journal */}
      {fiche && (
        <article className="card space-y-3 ring-1 ring-or-500/50">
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
            <Link to="/phrases/fiche" className="underline opacity-75">{v('Modifier ma fiche', 'Modifier ma fiche')}</Link>
            <Link to="/phrases/meditation" className="underline opacity-75">Mode méditation</Link>
          </div>
        </article>
      )}
      {/* Pas encore de fiche, mais des phrases gardées sur ce téléphone */}
      {!fiche && gardees > 0 && (
        <Link to="/phrases" className="card block space-y-1 ring-1 ring-or-500/50">
          <p className="eyebrow">Semaine 2</p>
          <p className="font-poesie text-xl">Mes phrases de méditation ›</p>
          <p className="text-sm opacity-75">
            {v(`${gardees} phrase${gardees > 1 ? 's' : ''} gardée${gardees > 1 ? 's' : ''} sur 5. Reprendre avec l’accompagnant.`, `${gardees} phrase${gardees > 1 ? 's' : ''} gardée${gardees > 1 ? 's' : ''} sur 5. Reprendre avec l’accompagnant.`)}
          </p>
        </Link>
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
