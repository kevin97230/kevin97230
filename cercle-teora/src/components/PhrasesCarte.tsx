import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { chargerFiche } from '../lib/phrases'

/**
 * « Mes phrases de méditation » : l'accompagnant n'est proposé que pendant l'étape 2 ;
 * la fiche et le mode méditation restent accessibles ensuite.
 */
export function PhrasesCarte({ etape2 }: { etape2: boolean }) {
  const { tu } = useAuth()
  const v = (a: string, b: string) => (tu ? a : b)
  const [aUneFiche, setAUneFiche] = useState<boolean | null>(null)

  useEffect(() => { chargerFiche().then((f) => setAUneFiche(Boolean(f)), () => setAUneFiche(false)) }, [])

  if (aUneFiche === null || (!etape2 && !aUneFiche)) return null

  return (
    <section className="card space-y-3">
      <p className="eyebrow">Semaine 2</p>
      <p className="font-poesie text-2xl leading-tight">Mes phrases de méditation</p>
      {etape2 && (
        <p className="text-sm leading-relaxed opacity-80">
          {v('Un accompagnant t’aide, une question à la fois, à trouver les cinq phrases que tu diras pendant ta méditation.',
            'Un accompagnant vous aide, une question à la fois, à trouver les cinq phrases que vous direz pendant votre méditation.')}
        </p>
      )}
      <div className="grid gap-2">
        {etape2 && <Link to="/phrases" className="btn-primary text-center">{aUneFiche ? 'Reprendre avec l’accompagnant' : 'Préparer mes phrases'}</Link>}
        {aUneFiche && <Link to="/phrases/fiche" className="btn-ghost text-center">Ma fiche</Link>}
        {aUneFiche && <Link to="/phrases/meditation" className="btn-ghost text-center">Mode méditation</Link>}
      </div>
    </section>
  )
}
