import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { formatDay } from '../lib/dates'
import { JOURS_PAR_ETAPE, titreCourt, type useParcours } from '../lib/parcours'
import { currentSubscription, enablePush, pushSupported } from '../lib/push'
import { ErrorText } from './ui'

type Parcours = ReturnType<typeof useParcours>

/** Les 7 jours de l'étape : validés, aujourd'hui, à venir */
export function SeptJours({ faits, faitAujourdhui }: { faits: number; faitAujourdhui: boolean }) {
  return (
    <div className="flex gap-1.5" aria-label={`${faits} jour${faits > 1 ? 's' : ''} sur ${JOURS_PAR_ETAPE}`}>
      {Array.from({ length: JOURS_PAR_ETAPE }, (_, i) => {
        const fait = i < faits
        const aujourdhui = !faitAujourdhui && i === faits
        return (
          <span key={i} className={`flex h-7 flex-1 items-center justify-center rounded-full text-[11px] ${
            fait ? 'bg-or-500 text-eau-950' : aujourdhui ? 'ring-2 ring-or-500 text-or-700 dark:text-or-300' : 'bg-eau-100/70 text-eau-700/60 dark:bg-nuit-800 dark:text-eau-100/40'}`}>
            {fait ? '✓' : i + 1}
          </span>
        )
      })}
    </div>
  )
}

/** Avertissement après un jour manqué : le membre choisit de recommencer l'étape ou de poursuivre */
export function JourManque({ parcours }: { parcours: Parcours }) {
  const { tu } = useAuth()
  const v = (a: string, b: string) => (tu ? a : b)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const { manquesNonVus, etape } = parcours.etat
  if (manquesNonVus.length === 0) return null
  const liste = manquesNonVus.map((d) => formatDay(d, { weekday: 'long', day: 'numeric', month: 'long' }))
  const act = async (f: () => Promise<void>) => {
    setBusy(true); setError('')
    try { await f() } catch (e) { setError(e instanceof Error ? e.message : 'Erreur') } finally { setBusy(false) }
  }
  return (
    <div className="rounded-3xl border border-or-500/60 bg-or-100/60 p-5 text-eau-900 dark:bg-nuit-800 dark:text-or-100">
      <p className="font-poesie text-2xl">{manquesNonVus.length > 1 ? `${manquesNonVus.length} jours manqués` : 'Un jour manqué'}</p>
      <p className="mt-2 text-sm leading-relaxed">
        {v('Tu n’as pas fait ta méditation', 'Vous n’avez pas fait votre méditation')} {manquesNonVus.length > 1 ? 'les ' : 'le '}{liste.join(', ')}.
        {' '}Cette méditation se pratique chaque jour, sans interruption : sans cette régularité,
        {' '}<strong>son efficacité ne sera pas au rendez-vous.</strong>
      </p>
      <p className="mt-2 text-sm leading-relaxed">
        {v('C’est à toi de choisir', 'C’est à vous de choisir')} : recommencer l’étape {etape} au jour 1, ou poursuivre là où {v('tu en es', 'vous en êtes')}.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button className="btn-primary !px-3" disabled={busy} onClick={() => act(parcours.recommencer)}>Recommencer l’étape</button>
        <button className="btn-soft !px-3" disabled={busy} onClick={() => act(parcours.poursuivre)}>Poursuivre</button>
      </div>
      <ErrorText>{error}</ErrorText>
    </div>
  )
}

/** Propose d'activer les rappels sur le téléphone tant qu'ils ne le sont pas */
export function RappelsMeditation() {
  const { profile, tu } = useAuth()
  const [actif, setActif] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { currentSubscription().then((s) => setActif(Boolean(s))).catch(() => setActif(false)) }, [])
  if (!pushSupported() || actif !== false || !profile) return null
  return (
    <button className="btn-soft w-full !text-sm" disabled={busy}
      onClick={async () => { setBusy(true); setActif(await enablePush(profile.id)); setBusy(false) }}>
      🔔 {tu ? 'Active' : 'Activez'} les rappels de méditation (8 h et 20 h)
    </button>
  )
}

/** Carte d'accueil : le parcours de méditation, but premier de l'appli */
export function ParcoursCard({ parcours, sansRappels }: { parcours: Parcours; sansRappels?: boolean }) {
  const { tu } = useAuth()
  const v = (a: string, b: string) => (tu ? a : b)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const e = parcours.etat
  if (!parcours.loaded || e.phase === 'indisponible') return null

  const titre = titreCourt(e.meditation?.title)
  const commencer = async () => {
    setBusy(true); setError('')
    try { await parcours.commencer() } catch (err) { setError(err instanceof Error ? err.message : 'Erreur') } finally { setBusy(false) }
  }

  return (
    <section className="space-y-3">
      <p className="eyebrow">{v('Ta méditation', 'Votre méditation')}</p>
      <JourManque parcours={parcours} />
      <div className={`card space-y-4 ${e.phase === 'en_cours' && !e.faitAujourdhui ? 'ring-2 ring-or-500/70' : ''}`}>
        {e.phase === 'a_commencer' && (
          <>
            <p className="font-poesie text-2xl">Le parcours de méditation</p>
            <p className="text-sm leading-relaxed opacity-80">
              Des étapes de {JOURS_PAR_ETAPE} jours. Chaque jour, une méditation, sans en manquer un seul :
              {' '}c’est la régularité qui fait son efficacité. L’étape suivante s’ouvre quand les {JOURS_PAR_ETAPE} jours sont faits.
            </p>
            <p className="text-sm opacity-80">Étape 1{titre ? ` · ${titre}` : ''}</p>
            <button className="btn-primary w-full" disabled={busy} onClick={commencer}>Commencer le parcours aujourd’hui</button>
          </>
        )}

        {e.phase === 'en_cours' && (
          <>
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-poesie text-2xl">Étape {e.etape}{titre ? ` · ${titre}` : ''}</p>
              <p className="shrink-0 text-xs opacity-70">Jour {e.jourDuJour} sur {JOURS_PAR_ETAPE}</p>
            </div>
            <SeptJours faits={e.faits} faitAujourdhui={e.faitAujourdhui} />
            {e.faitAujourdhui ? (
              <p className="text-sm text-eau-700 dark:text-eau-200">✓ Méditation du jour faite. À demain{e.faits < JOURS_PAR_ETAPE ? ` pour le jour ${e.faits + 1}` : ''}.</p>
            ) : (
              <Link to="/meditation" className="btn-primary block w-full text-center">{v('Faire ma méditation du jour', 'Faire ma méditation du jour')}</Link>
            )}
          </>
        )}

        {e.phase === 'attente' && (
          <>
            <p className="font-poesie text-2xl">Étape {e.etape - 1} terminée ✓</p>
            <p className="text-sm opacity-80">{v('Bravo pour ta régularité.', 'Bravo pour votre régularité.')} {e.etape === 2
              ? v('Les 7 jours de l’étape 2 commencent demain. Tu peux dès maintenant préparer tes phrases de méditation.', 'Les 7 jours de l’étape 2 commencent demain. Vous pouvez dès maintenant préparer vos phrases de méditation.')
              : `L’étape ${e.etape} s’ouvre demain.`}</p>
            {e.etape === 2 && <Link to="/phrases" className="btn-primary block w-full text-center">Préparer mes phrases</Link>}
            <Link to={`/meditation/etape/${e.etape - 1}`} className="btn-soft block w-full text-center">Pratiquer à nouveau l’étape {e.etape - 1}</Link>
          </>
        )}

        {e.phase === 'prete' && (
          <>
            <p className="font-poesie text-2xl">L’étape {e.etape} est ouverte</p>
            {titre && <p className="text-sm opacity-80">{titre}</p>}
            <p className="text-sm opacity-80">{JOURS_PAR_ETAPE} jours, sans en manquer un. Le jour 1 commence quand {v('tu appuies', 'vous appuyez')}.</p>
            <button className="btn-primary w-full" disabled={busy} onClick={commencer}>Commencer l’étape {e.etape}</button>
          </>
        )}

        {e.phase === 'suite_a_venir' && (
          <>
            <p className="font-poesie text-2xl">Étape {e.etape - 1} terminée ✓</p>
            <p className="text-sm opacity-80">La suite du parcours arrive bientôt. {v('Tu seras', 'Vous serez')} prévenu·e dès qu’elle sera ouverte.</p>
            <Link to={`/meditation/etape/${e.etape - 1}`} className="btn-soft block w-full text-center">Pratiquer à nouveau l’étape {e.etape - 1}</Link>
          </>
        )}
        <ErrorText>{error}</ErrorText>
        {!sansRappels && (e.phase === 'en_cours' || e.phase === 'prete') && <RappelsMeditation />}
        <Link to="/meditation" className="block text-center text-xs underline opacity-70">Voir tout le parcours</Link>
      </div>
    </section>
  )
}
