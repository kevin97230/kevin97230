import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { AudioPlayer } from '../components/AudioPlayer'
import { JourManque, ParcoursCard, RappelsMeditation, SeptJours } from '../components/ParcoursCard'
import { PhrasesCarte } from '../components/PhrasesCarte'
import { Page, Spinner, ErrorText } from '../components/ui'
import { JOURS_PAR_ETAPE, titreCourt, useParcours } from '../lib/parcours'

/** Le parcours de méditation : la méditation du jour, validée quand l'écoute arrive à la fin */
export default function Meditation() {
  const { session, tu } = useAuth()
  const v = (a: string, b: string) => (tu ? a : b)
  const parcours = useParcours(session?.user.id)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const e = parcours.etat

  if (!parcours.loaded) return <Spinner />

  const m = e.meditation
  const fin = async () => {
    if (!m) return
    setError('')
    try {
      const r = await parcours.valider(m.id)
      if (!r.valide) return
      setMessage(r.etape_terminee
        ? `✓ Jour ${JOURS_PAR_ETAPE} validé : l’étape ${e.etape} est terminée. L’étape suivante s’ouvre demain.`
        : `✓ Méditation du jour validée (jour ${r.faits} sur ${JOURS_PAR_ETAPE}).`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'La validation n’a pas pu être enregistrée.')
    }
  }

  return (
    <Page eyebrow="Le parcours de méditation" title={e.phase === 'en_cours' && m ? `Étape ${e.etape}` : 'Méditation'}>
      {message && <p className="rounded-2xl bg-eau-50 px-4 py-3 text-sm text-eau-800 dark:bg-nuit-800 dark:text-eau-100">{message}</p>}
      {e.phase === 'en_cours' && m ? (
        <>
          <JourManque parcours={parcours} />
          <div className="card space-y-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-poesie text-2xl">{titreCourt(m.title) || m.title}</p>
              <p className="shrink-0 text-xs opacity-70">Jour {e.jourDuJour} sur {JOURS_PAR_ETAPE}</p>
            </div>
            <SeptJours faits={e.faits} faitAujourdhui={e.faitAujourdhui} />
            {m.audio_id ? (
              <div>
                <AudioPlayer audioId={m.audio_id} title={m.title} duration={m.audio?.duration_seconds} onEnded={fin} />
                <p className="mt-2 text-center text-xs opacity-60">
                  {e.faitAujourdhui
                    ? v('Ta méditation du jour est faite. Tu peux la réécouter si tu le souhaites.', 'Votre méditation du jour est faite. Vous pouvez la réécouter si vous le souhaitez.')
                    : v('La méditation du jour est validée quand tu l’écoutes jusqu’au bout.', 'La méditation du jour est validée quand vous l’écoutez jusqu’au bout.')}
                </p>
              </div>
            ) : (
              <p className="text-sm opacity-70">L’audio de cette étape n’est pas encore disponible.</p>
            )}
            <ErrorText>{error}</ErrorText>
            <RappelsMeditation />
          </div>
          {m.body && <p className="whitespace-pre-line leading-relaxed">{m.body}</p>}
        </>
      ) : (
        <ParcoursCard parcours={parcours} />
      )}

      {e.phase !== 'indisponible' && e.etape >= 2 && <PhrasesCarte etape2={e.etape === 2 && e.phase !== 'attente'} />}

      {e.phase !== 'indisponible' && (
        <section>
          <p className="eyebrow mb-3">Les étapes</p>
          <ol className="space-y-2">
            {e.etapes.map((s) => {
              const contenu = (
                <>
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm ${
                    s.statut === 'faite' ? 'border-or-500 bg-or-500 text-eau-950' : s.statut === 'en_cours' ? 'border-or-500 text-or-700 dark:text-or-300' : 'border-eau-300/60'}`}>
                    {s.statut === 'faite' ? '✓' : s.statut === 'a_venir' ? '🔒︎' : s.numero}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-poesie text-lg leading-tight">Étape {s.numero}{s.titre ? ` · ${titreCourt(s.titre) || s.titre}` : ''}</span>
                    <span className="block text-[11px] opacity-65">
                      {s.statut === 'faite' ? 'Terminée' : s.statut === 'en_cours' ? `En cours · ${e.faits} jour${e.faits > 1 ? 's' : ''} sur ${JOURS_PAR_ETAPE}` : s.titre ? `${JOURS_PAR_ETAPE} jours` : 'Bientôt'}
                    </span>
                    {s.statut === 'faite' && (
                      <span className="mt-0.5 block text-xs font-medium text-or-700 dark:text-or-300">Pratiquer à nouveau ›</span>
                    )}
                  </span>
                </>
              )
              const classes = `card flex items-center gap-3 !p-4 ${s.statut === 'a_venir' ? 'opacity-60' : ''}`
              return (
                <li key={s.numero}>
                  {/* Une étape terminée reste ouverte : le membre peut y revenir pratiquer quand il le souhaite */}
                  {s.statut === 'faite'
                    ? <Link to={`/meditation/etape/${s.numero}`} className={classes}>{contenu}</Link>
                    : <div className={classes}>{contenu}</div>}
                </li>
              )
            })}
          </ol>
        </section>
      )}
    </Page>
  )
}
