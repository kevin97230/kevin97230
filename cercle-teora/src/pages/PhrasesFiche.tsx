import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { chargerFiche, effacerBrouillon, enregistrerFiche, ETAPES, FICHE_VIDE, supprimerFiche, type Fiche } from '../lib/phrases'
import { ErrorText, Page, Spinner } from '../components/ui'

/** Ma fiche : l'émotion, ses états d'esprit et les cinq phrases, modifiables à la main */
export default function PhrasesFiche() {
  const { session, tu } = useAuth()
  const v = (a: string, b: string) => (tu ? a : b)
  const nav = useNavigate()
  const proposee = (useLocation().state as { fiche?: Fiche } | null)?.fiche ?? null
  const [fiche, setFiche] = useState<Fiche | null>(proposee)
  const [enregistree, setEnregistree] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [ouvert, setOuvert] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    chargerFiche().then((f) => {
      setEnregistree(Boolean(f))
      if (!proposee && f) setFiche({ emotion: f.emotion, etats_esprit: f.etats_esprit ?? [], reconnaissance: f.reconnaissance, admission: f.admission, declaration: f.declaration, abandon: f.abandon, gratitude: f.gratitude })
      setLoaded(true)
    }, () => setLoaded(true))
    supabase.rpc('phrases_accompagnant_ouvert').then(({ data }) => setOuvert(Boolean(data)), () => undefined)
  }, [proposee])

  if (!loaded) return <Spinner />

  if (!fiche) {
    return (
      <Page back="/meditation" eyebrow="Semaine 2" title="Ma fiche">
        <div className="card space-y-3">
          <p>{v('Tu n’as pas encore de fiche.', 'Vous n’avez pas encore de fiche.')}</p>
          {ouvert && <Link to="/phrases" className="btn-primary block text-center">Préparer mes phrases avec l’accompagnant</Link>}
        </div>
      </Page>
    )
  }

  const maj = (patch: Partial<Fiche>) => { setFiche({ ...(fiche ?? FICHE_VIDE), ...patch }); setMessage('') }
  const complete = fiche.emotion.trim() && ETAPES.every((s) => String(fiche[s.cle]).trim())

  const enregistrer = async () => {
    if (!session) return
    setBusy(true); setError(''); setMessage('')
    try {
      await enregistrerFiche(session.user.id, fiche)
      effacerBrouillon(session.user.id)
      setEnregistree(true)
      setMessage(v('✓ Ta fiche est enregistrée.', '✓ Votre fiche est enregistrée.'))
      nav('/phrases/fiche', { replace: true, state: null })
    } catch (e) { setError(e instanceof Error ? e.message : 'Erreur') } finally { setBusy(false) }
  }
  const supprimer = async () => {
    if (!window.confirm(v('Supprimer définitivement ta fiche ?', 'Supprimer définitivement votre fiche ?'))) return
    setBusy(true); setError('')
    try { await supprimerFiche(); nav('/meditation', { replace: true }) } catch (e) { setError(e instanceof Error ? e.message : 'Erreur'); setBusy(false) }
  }

  return (
    <Page back="/meditation" eyebrow="Semaine 2 · mes phrases de méditation" title="Ma fiche">
      {proposee && !enregistree && (
        <p className="rounded-2xl bg-or-100/60 px-4 py-3 text-sm text-eau-900 dark:bg-nuit-800 dark:text-or-100">
          {v('Ta fiche n’est pas encore dans ton compte : relis, complète ce qui manque, puis appuie sur « Enregistrer ma fiche ».', 'Votre fiche n’est pas encore dans votre compte : relisez, complétez ce qui manque, puis appuyez sur « Enregistrer ma fiche ».')}
        </p>
      )}

      <section className="card space-y-4">
        <label className="block text-sm">L’émotion à démémoriser
          <input className="input mt-1" value={fiche.emotion} maxLength={200} onChange={(e) => maj({ emotion: e.target.value })} />
        </label>
        <label className="block text-sm">{v('Le ou les états d’esprit (un par ligne)', 'Le ou les états d’esprit (un par ligne)')}
          <textarea className="input mt-1 min-h-[6rem]" value={fiche.etats_esprit.join('\n')} maxLength={1500}
            onChange={(e) => maj({ etats_esprit: e.target.value.split('\n').slice(0, 5) })} />
        </label>
      </section>

      {ETAPES.map((s, i) => (
        <section key={s.cle} className="card space-y-2">
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-poesie text-xl">{i + 1}. {s.nom}</p>
            {s.cle === 'declaration' && <span className="text-[11px] uppercase tracking-wider text-or-700 dark:text-or-300">à dire à voix haute</span>}
          </div>
          <p className="text-xs opacity-65">{s.aide}</p>
          <textarea className="input min-h-[7rem] !text-[15px] leading-snug" value={String(fiche[s.cle])} maxLength={600}
            onChange={(e) => maj({ [s.cle]: e.target.value } as Partial<Fiche>)} />
        </section>
      ))}

      {message && <p className="rounded-2xl bg-eau-50 px-4 py-3 text-sm text-eau-800 dark:bg-nuit-800 dark:text-eau-100">{message}</p>}
      <ErrorText>{error}</ErrorText>
      <div className="space-y-2">
        <button className="btn-primary w-full" disabled={busy || !complete} onClick={enregistrer}>Enregistrer ma fiche</button>
        {enregistree && <Link to="/phrases/meditation" className="btn-soft block w-full text-center">☾ Mode méditation</Link>}
        {ouvert && <Link to="/phrases" className="block text-center text-xs underline opacity-70">Revenir à l’accompagnant</Link>}
        {enregistree && <button className="block w-full pt-2 text-center text-xs text-rose-700 underline dark:text-rose-300" disabled={busy} onClick={supprimer}>Supprimer ma fiche</button>}
      </div>
    </Page>
  )
}
