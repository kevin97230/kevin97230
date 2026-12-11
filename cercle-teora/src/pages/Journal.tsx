import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { formatDay } from '../lib/dates'
import { avancement, chargerFiche, lireBrouillon } from '../lib/phrases'
import { Empty, Page, Spinner } from '../components/ui'

interface Entry { id: string; day: string; question: string; answer: string }

export default function Journal() {
  const { t, session, tu } = useAuth()
  const v = (a: string, b: string) => (tu ? a : b)
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [aUneFiche, setAUneFiche] = useState(false)
  const userId = session?.user.id
  // Phrases gardées sur ce téléphone, fiche pas encore enregistrée
  const gardees = userId ? avancement(lireBrouillon(userId)).gardees : 0

  useEffect(() => {
    supabase.from('journal_entries').select('id,day,question,answer').order('day', { ascending: false })
      .then(({ data }) => setEntries(data ?? []))
    chargerFiche().then((f) => setAUneFiche(Boolean(f)), () => undefined)
  }, [])
  if (!entries) return <Spinner />
  return (
    <Page title={t('moi.journal')} eyebrow={t('journal.private')}>
      {/* Les phrases de méditation vivent dans « Ma fiche » : un accès direct depuis le journal */}
      {(aUneFiche || gardees > 0) && (
        <Link to={aUneFiche ? '/phrases/fiche' : '/phrases'} className="card block space-y-1 ring-1 ring-or-500/50">
          <p className="eyebrow">Semaine 2</p>
          <p className="font-poesie text-xl">{v('Mes phrases de méditation', 'Mes phrases de méditation')} ›</p>
          <p className="text-sm opacity-75">
            {aUneFiche
              ? v('Ta fiche : ton émotion et tes cinq phrases.', 'Votre fiche : votre émotion et vos cinq phrases.')
              : v(`${gardees} phrase${gardees > 1 ? 's' : ''} gardée${gardees > 1 ? 's' : ''} sur 5. Reprendre avec l’accompagnant.`, `${gardees} phrase${gardees > 1 ? 's' : ''} gardée${gardees > 1 ? 's' : ''} sur 5. Reprendre avec l’accompagnant.`)}
          </p>
        </Link>
      )}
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
