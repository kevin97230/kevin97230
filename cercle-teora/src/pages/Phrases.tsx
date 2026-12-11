import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { detresse } from '../lib/detresse'
import { chargerFiche, ErreurAccompagnant, ETAPES, parler, type Bloc, type Fiche, type MessageApi } from '../lib/phrases'
import { EncartUrgence } from '../components/EncartUrgence'
import { ErrorText, Page, Spinner } from '../components/ui'

type Bulle = { role: 'membre' | 'accompagnant'; texte: string; formulations?: string[]; etape?: number }

const CLE_ARRET = 'teora-phrases-arret'

/** « Mes phrases de méditation » : accord, puis conversation guidée avec l'accompagnant (étape 2 du parcours) */
export default function Phrases() {
  const { profile, tu, refreshProfile } = useAuth()
  const v = (a: string, b: string) => (tu ? a : b)
  const nav = useNavigate()
  const [ouvert, setOuvert] = useState<boolean | null>(null)
  const [aUneFiche, setAUneFiche] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Conversation : en mémoire uniquement, jamais enregistrée
  const [api, setApi] = useState<MessageApi[]>([])
  const [bulles, setBulles] = useState<Bulle[]>([])
  const [saisie, setSaisie] = useState('')
  const [etape, setEtape] = useState(1)
  const [fiche, setFiche] = useState<Fiche | null>(null)
  const [restants, setRestants] = useState<number | null>(null)
  const [arret, setArret] = useState(() => { try { return sessionStorage.getItem(CLE_ARRET) === '1' } catch { return false } })
  const finRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    supabase.rpc('phrases_accompagnant_ouvert').then(({ data }) => setOuvert(Boolean(data)), () => setOuvert(false))
    chargerFiche().then((f) => setAUneFiche(Boolean(f)), () => undefined)
  }, [])
  useEffect(() => { finRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [bulles, fiche])

  const arreter = () => {
    setArret(true)
    try { sessionStorage.setItem(CLE_ARRET, '1') } catch { /* rien */ }
  }

  if (!profile || ouvert === null) return <Spinner />

  if (!ouvert) {
    return (
      <Page back="/meditation" eyebrow="Semaine 2" title="Mes phrases de méditation">
        <div className="card space-y-3">
          <p className="leading-relaxed">L’accompagnant s’ouvre quand l’étape 1 du parcours est terminée, et reste ouvert pendant toute l’étape 2.</p>
          {aUneFiche && <Link to="/phrases/fiche" className="btn-primary block text-center">{v('Voir ma fiche', 'Voir ma fiche')}</Link>}
        </div>
      </Page>
    )
  }

  if (!profile.phrases_consent_at) {
    const accepter = async () => {
      setBusy(true); setError('')
      const { error: e } = await supabase.rpc('phrases_consentir')
      if (e) setError('L’accord n’a pas pu être enregistré.')
      else await refreshProfile()
      setBusy(false)
    }
    return (
      <Page back="/meditation" eyebrow="Semaine 2" title="Mes phrases de méditation">
        <div className="card space-y-3 text-[15px] leading-relaxed">
          <p>{v('Un accompagnant va t’aider, par une conversation douce, à préparer les cinq phrases que tu diras pendant ta méditation : reconnaissance, admission, déclaration, abandon et gratitude.',
            'Un accompagnant va vous aider, par une conversation douce, à préparer les cinq phrases que vous direz pendant votre méditation : reconnaissance, admission, déclaration, abandon et gratitude.')}</p>
          <p className="eyebrow pt-1">Ce qui est enregistré</p>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li><strong>La conversation n’est jamais enregistrée.</strong> {v('Elle disparaît quand tu quittes l’écran.', 'Elle disparaît quand vous quittez l’écran.')}</li>
            <li>{v('Seule ta fiche est conservée (l’émotion, ses états d’esprit et tes cinq phrases), et seulement quand tu appuies sur « Enregistrer ma fiche ».', 'Seule votre fiche est conservée (l’émotion, ses états d’esprit et vos cinq phrases), et seulement quand vous appuyez sur « Enregistrer ma fiche ».')}</li>
            <li>{v('Ta fiche n’est visible que par toi, pas même par TEORA. Tu peux la modifier ou la supprimer à tout moment.', 'Votre fiche n’est visible que par vous, pas même par TEORA. Vous pouvez la modifier ou la supprimer à tout moment.')}</li>
            <li>{v('Pour te répondre, l’accompagnant (Claude, de la société Anthropic) reçoit tes messages, sans ton nom ni ton email.', 'Pour vous répondre, l’accompagnant (Claude, de la société Anthropic) reçoit vos messages, sans votre nom ni votre email.')}</li>
          </ul>
          <p className="text-sm opacity-75">L’accompagnant n’est ni médecin ni thérapeute. En cas de détresse, les numéros d’urgence restent accessibles à tout moment.</p>
          <ErrorText>{error}</ErrorText>
          <button className="btn-primary w-full" disabled={busy} onClick={accepter}>{v('J’ai compris, je commence', 'J’ai compris, je commence')}</button>
          <Link to="/confidentialite" className="block text-center text-xs underline opacity-70">Politique de confidentialité</Link>
        </div>
      </Page>
    )
  }

  const envoyer = async (texte: string) => {
    const t = texte.trim()
    if (!t || busy || arret) return
    setError('')
    setSaisie('')
    setBulles((b) => [...b, { role: 'membre', texte: t }, { role: 'accompagnant', texte: '' }])
    // Détresse : on n'envoie rien à l'accompagnant, l'exercice s'arrête
    if (detresse(t)) { setBulles((b) => b.slice(0, -1)); arreter(); return }

    // Réponses aux outils du dernier message de l'accompagnant, puis le texte du membre
    const dernier = api[api.length - 1]
    const resultats: Bloc[] = dernier?.role === 'assistant'
      ? dernier.content.filter((b): b is Extract<Bloc, { type: 'tool_use' }> => b.type === 'tool_use')
        .map((b) => ({ type: 'tool_result', tool_use_id: b.id, content: 'Affiché au membre.' }))
      : []
    const historique: MessageApi[] = [...api, { role: 'user', content: [...resultats, { type: 'text', text: t }] }]

    setBusy(true)
    const majDerniere = (f: (b: Bulle) => Bulle) => setBulles((bs) => [...bs.slice(0, -1), f(bs[bs.length - 1])])
    try {
      await parler(historique, (e) => {
        if (e.type === 'texte') majDerniere((b) => ({ ...b, texte: b.texte + e.delta }))
        else if (e.type === 'formulations') { setEtape(e.etape); majDerniere((b) => ({ ...b, formulations: e.formulations, etape: e.etape })) }
        else if (e.type === 'fiche') setFiche(e.fiche)
        else if (e.type === 'fin') { setApi([...historique, { role: 'assistant', content: e.content }]); setRestants(e.restants) }
        else if (e.type === 'detresse') { setBulles((b) => b.slice(0, -1)); arreter() }
        else if (e.type === 'erreur') setError(e.message)
      })
      // L'accompagnant a lui-même orienté vers les numéros d'urgence : l'exercice s'arrête
      setBulles((bs) => {
        const d = bs[bs.length - 1]
        if (d?.role === 'accompagnant' && /\b3114\b/.test(d.texte)) arreter()
        return d?.role === 'accompagnant' && !d.texte && !d.formulations ? bs.slice(0, -1) : bs
      })
    } catch (e) {
      setBulles((b) => b.slice(0, -1))
      setError(e instanceof ErreurAccompagnant || e instanceof Error ? e.message : 'L’accompagnant ne répond pas.')
      if (e instanceof ErreurAccompagnant && e.ferme) setOuvert(false)
    } finally {
      setBusy(false)
    }
  }

  const nomEtape = ETAPES[etape - 1]?.nom ?? ''

  return (
    <Page back="/meditation" eyebrow="Semaine 2 · avec l’accompagnant" title="Mes phrases de méditation">
      {arret && <EncartUrgence />}

      <div className="card space-y-2 !p-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-medium">Étape {etape}/5 · {nomEtape}</p>
          {aUneFiche && <Link to="/phrases/fiche" className="text-xs underline opacity-70">Ma fiche</Link>}
        </div>
        <div className="flex gap-1.5" aria-hidden>
          {ETAPES.map((s, i) => <span key={s.cle} className={`h-1.5 flex-1 rounded-full ${i < etape ? 'bg-or-500' : 'bg-eau-100 dark:bg-nuit-800'}`} />)}
        </div>
        <p className="text-xs opacity-65">{ETAPES[etape - 1]?.aide}</p>
      </div>

      <div className="space-y-3">
        {bulles.length === 0 && !arret && (
          <div className="card space-y-3">
            <p className="leading-relaxed">{v('Installe-toi tranquillement, avec ton carnet si tu l’as. L’accompagnant va te poser une question à la fois. Prends ton temps pour répondre.',
              'Installez-vous tranquillement, avec votre carnet si vous l’avez. L’accompagnant va vous poser une question à la fois. Prenez votre temps pour répondre.')}</p>
            <button className="btn-primary w-full" disabled={busy} onClick={() => envoyer('Bonjour, je voudrais préparer mes cinq phrases de méditation.')}>Commencer</button>
          </div>
        )}
        {bulles.map((b, i) => (
          <div key={i} className={b.role === 'membre' ? 'ml-10 rounded-3xl rounded-br-md bg-eau-600 px-4 py-3 text-white' : 'mr-6 space-y-3'}>
            {b.role === 'accompagnant'
              ? (
                <>
                  <p className="whitespace-pre-line rounded-3xl rounded-bl-md bg-white/90 px-4 py-3 leading-relaxed dark:bg-nuit-900">
                    {b.texte || (busy && i === bulles.length - 1 ? <span className="opacity-50">…</span> : null)}
                  </p>
                  {b.formulations && i === bulles.length - 1 && !arret && (
                    <div className="space-y-2">
                      {b.formulations.map((f, j) => (
                        <button key={j} disabled={busy} onClick={() => setSaisie(f)}
                          className="block w-full rounded-2xl border border-or-500/70 bg-or-100/50 px-4 py-3 text-left text-[15px] leading-snug dark:bg-nuit-800">
                          « {f} »
                        </button>
                      ))}
                      <p className="text-xs opacity-65">{v('Touche une proposition pour la reprendre, modifie-la si tu veux, puis envoie. Ou écris la tienne.',
                        'Touchez une proposition pour la reprendre, modifiez-la si vous voulez, puis envoyez. Ou écrivez la vôtre.')}</p>
                    </div>
                  )}
                </>
              )
              : <p className="whitespace-pre-line leading-relaxed">{b.texte}</p>}
          </div>
        ))}
        {fiche && (
          <div className="card space-y-3 ring-2 ring-or-500/70">
            <p className="font-poesie text-2xl">{v('Ta fiche est prête', 'Votre fiche est prête')}</p>
            <p className="text-sm opacity-80">{v('Rien n’est encore enregistré. Relis tes phrases, ajuste-les si besoin, puis enregistre ta fiche.', 'Rien n’est encore enregistré. Relisez vos phrases, ajustez-les si besoin, puis enregistrez votre fiche.')}</p>
            <button className="btn-primary w-full" onClick={() => nav('/phrases/fiche', { state: { fiche } })}>{v('Voir et enregistrer ma fiche', 'Voir et enregistrer ma fiche')}</button>
          </div>
        )}
        <div ref={finRef} />
      </div>

      <ErrorText>{error}</ErrorText>

      {bulles.length > 0 && !arret && !fiche && (
        <form className="sticky bottom-20 space-y-2 rounded-3xl bg-white/95 p-3 shadow-lg dark:bg-nuit-900" onSubmit={(e) => { e.preventDefault(); void envoyer(saisie) }}>
          <textarea className="input min-h-[4.5rem] !text-[15px]" value={saisie} onChange={(e) => setSaisie(e.target.value)} maxLength={1500}
            placeholder={v('Écris ta réponse…', 'Écrivez votre réponse…')} disabled={busy} />
          <div className="flex items-center gap-2">
            {etape > 1 && (
              <button type="button" className="btn-soft !px-3 !py-2 !text-xs" disabled={busy}
                onClick={() => envoyer(`Je voudrais revenir à l’étape ${etape - 1} (${ETAPES[etape - 2].nom}) pour la reprendre.`)}>← Étape précédente</button>
            )}
            {restants !== null && restants <= 5 && <span className="text-[11px] opacity-60">{restants} message{restants > 1 ? 's' : ''} restant{restants > 1 ? 's' : ''} aujourd’hui</span>}
            <button className="btn-primary ml-auto !px-5 !py-2" disabled={busy || !saisie.trim()}>{busy ? '…' : 'Envoyer'}</button>
          </div>
        </form>
      )}
    </Page>
  )
}
