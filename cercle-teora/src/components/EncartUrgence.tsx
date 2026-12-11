import { useAuth } from '../auth/AuthProvider'

const NUMEROS = [
  { numero: '3114', texte: 'Prévention du suicide · gratuit, 24 h/24' },
  { numero: '15', texte: 'SAMU' },
  { numero: '112', texte: 'Urgences' },
]

/** Encart fixe affiché dès qu'un mot de détresse apparaît, quoi que réponde l'accompagnant */
export function EncartUrgence() {
  const { tu } = useAuth()
  const v = (a: string, b: string) => (tu ? a : b)
  return (
    <div role="alert" className="sticky top-2 z-40 rounded-3xl border-2 border-rose-400 bg-rose-50 p-5 text-rose-950 shadow-lg dark:bg-rose-950 dark:text-rose-50">
      <p className="font-poesie text-2xl">{v('Tu n’es pas seul·e', 'Vous n’êtes pas seul·e')}</p>
      <p className="mt-2 text-sm leading-relaxed">
        {v('Ce que tu traverses compte. L’exercice s’arrête ici pour aujourd’hui. Si tu es en danger ou si la détresse te dépasse, appelle maintenant :',
          'Ce que vous traversez compte. L’exercice s’arrête ici pour aujourd’hui. Si vous êtes en danger ou si la détresse vous dépasse, appelez maintenant :')}
      </p>
      <ul className="mt-3 space-y-2">
        {NUMEROS.map((n) => (
          <li key={n.numero}>
            <a href={`tel:${n.numero}`} className="flex items-center gap-4 rounded-2xl bg-white/80 px-4 py-2 dark:bg-black/30">
              <span className="min-w-[3.5rem] font-poesie text-3xl">{n.numero}</span>
              <span className="text-sm">{n.texte}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm leading-relaxed">
        {v('Tu peux aussi écrire à TEORA dans L’Écoute, ou appeler une personne de confiance.', 'Vous pouvez aussi écrire à TEORA dans L’Écoute, ou appeler une personne de confiance.')}
      </p>
    </div>
  )
}
