import { Link, Navigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { AudioPlayer } from '../components/AudioPlayer'
import { Empty, Page, Spinner } from '../components/ui'
import { titreCourt, useParcours } from '../lib/parcours'

/**
 * Pratique libre d'une étape déjà terminée.
 * Le membre peut revenir aussi souvent qu'il le souhaite : l'écoute ne valide aucun jour
 * et ne change rien à sa progression (parcours_valider refuse une étape autre que l'étape en cours).
 * Chaque écoute reste enregistrée dans l'historique d'écoute (begin_listen → listen_events).
 */
export default function EtapePratique() {
  const { numero } = useParams()
  const { session, tu } = useAuth()
  const v = (a: string, b: string) => (tu ? a : b)
  const parcours = useParcours(session?.user.id)

  if (!parcours.loaded) return <Spinner />

  const n = Number(numero)
  const e = parcours.etat
  const etape = e.etapes.find((s) => s.numero === n)

  // L'étape en cours se pratique sur la page du parcours, où l'écoute valide le jour
  if (etape?.statut === 'en_cours') return <Navigate to="/meditation" replace />

  if (etape?.statut !== 'faite') {
    return (
      <Page back="/meditation" eyebrow="Le parcours de méditation" title={Number.isFinite(n) ? `Étape ${n}` : 'Étape'}>
        <Empty>Cette étape n’est pas encore ouverte. Elle s’ouvrira quand les étapes précédentes seront terminées.</Empty>
      </Page>
    )
  }

  const m = parcours.meditations.find((x) => x.parcours_etape === n)
  const titre = titreCourt(m?.title) || m?.title

  return (
    <Page back="/meditation" eyebrow="Pratique libre" title={`Étape ${n}${titre ? ` · ${titre}` : ''}`}>
      <p className="rounded-2xl bg-eau-50 px-4 py-3 text-sm leading-relaxed text-eau-800 dark:bg-nuit-800 dark:text-eau-100">
        {v('Tu as terminé cette étape. Tu peux y revenir aussi souvent que tu le souhaites :',
          'Vous avez terminé cette étape. Vous pouvez y revenir aussi souvent que vous le souhaitez :')}
        {' '}cette écoute ne change rien à {v('ta', 'votre')} progression.
      </p>

      {e.phase === 'en_cours' && !e.faitAujourdhui && (
        <Link to="/meditation" className="btn-soft block w-full text-center !text-sm">
          {v('Ta', 'Votre')} méditation du jour (étape {e.etape}) n’est pas encore faite
        </Link>
      )}

      {!m ? (
        <Empty>Cette méditation n’est pas disponible pour le moment.</Empty>
      ) : (
        <>
          <div className="card space-y-3">
            {m.audio_id ? (
              <AudioPlayer audioId={m.audio_id} title={m.title} duration={m.audio?.duration_seconds} />
            ) : (
              <p className="text-sm opacity-70">L’audio de cette étape n’est pas disponible.</p>
            )}
          </div>
          {m.body && <p className="whitespace-pre-line leading-relaxed">{m.body}</p>}
        </>
      )}
    </Page>
  )
}
