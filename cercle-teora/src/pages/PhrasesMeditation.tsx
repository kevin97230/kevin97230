import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { chargerFiche, ETAPES, type FicheRow } from '../lib/phrases'

type WakeLock = { release: () => Promise<void> }

/** Mode méditation : plein écran, une phrase à la fois, un toucher passe à la suivante */
export default function PhrasesMeditation() {
  const { tu } = useAuth()
  const nav = useNavigate()
  const [fiche, setFiche] = useState<FicheRow | null | undefined>(undefined)
  const [i, setI] = useState(-1) // -1 : écran d'entrée ; 5 : fin

  useEffect(() => { chargerFiche().then(setFiche, () => setFiche(null)) }, [])

  // L'écran reste allumé pendant la méditation
  useEffect(() => {
    let lock: WakeLock | null = null
    const nav2 = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<WakeLock> } }
    nav2.wakeLock?.request('screen').then((l) => { lock = l }, () => undefined)
    return () => { void lock?.release().catch(() => undefined) }
  }, [])

  const quitter = () => nav('/phrases/fiche', { replace: true })
  const suivant = () => setI((n) => Math.min(n + 1, ETAPES.length))

  const fond = 'fixed inset-0 z-[200] flex select-none flex-col bg-[#071318] text-[#f3ead7]'

  if (fiche === undefined) return <div className={fond} />
  if (!fiche) {
    return (
      <div className={`${fond} items-center justify-center gap-6 px-8 text-center`}>
        <p className="font-poesie text-2xl">Aucune fiche enregistrée.</p>
        <button className="text-sm underline opacity-70" onClick={quitter}>Retour</button>
      </div>
    )
  }

  const etape = ETAPES[i]
  return (
    <div className={fond} onClick={suivant} role="button" aria-label="Phrase suivante">
      <button aria-label="Quitter le mode méditation" onClick={(e) => { e.stopPropagation(); quitter() }}
        className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] h-10 w-10 rounded-full text-xl opacity-40">×</button>

      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        {i === -1 && (
          <>
            <p className="font-poesie text-4xl leading-tight">{tu ? 'Installe-toi' : 'Installez-vous'}</p>
            <p className="mt-6 max-w-sm text-lg leading-relaxed opacity-75">
              {tu ? 'Fais ton induction. Quand tu es prêt·e, touche l’écran pour la première phrase.' : 'Faites votre induction. Quand vous êtes prêt·e, touchez l’écran pour la première phrase.'}
            </p>
          </>
        )}
        {etape && (
          <>
            <p className="text-xs uppercase tracking-[0.3em] opacity-50">{i + 1} · {etape.nom}</p>
            <p className="mt-8 max-w-xl font-poesie text-[clamp(1.9rem,7vw,3.2rem)] leading-snug">{String(fiche[etape.cle])}</p>
            {etape.cle === 'declaration' && <p className="mt-8 text-sm uppercase tracking-[0.25em] text-[#d9b46a]">à dire à voix haute</p>}
          </>
        )}
        {i >= ETAPES.length && (
          <>
            <p className="font-poesie text-4xl leading-tight">Merci</p>
            <p className="mt-6 max-w-sm text-lg leading-relaxed opacity-75">{tu ? 'Reste encore un instant dans cette gratitude.' : 'Restez encore un instant dans cette gratitude.'}</p>
            <div className="mt-10 flex gap-6 text-sm">
              <button className="underline opacity-70" onClick={(e) => { e.stopPropagation(); setI(-1) }}>Recommencer</button>
              <button className="underline opacity-70" onClick={(e) => { e.stopPropagation(); quitter() }}>Terminer</button>
            </div>
          </>
        )}
      </div>

      <div className="flex justify-center gap-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]" aria-hidden>
        {ETAPES.map((s, n) => <span key={s.cle} className={`h-1.5 w-1.5 rounded-full ${n <= i ? 'bg-[#d9b46a]' : 'bg-white/20'}`} />)}
      </div>
    </div>
  )
}
