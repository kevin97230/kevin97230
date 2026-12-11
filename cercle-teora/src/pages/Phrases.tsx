import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { detresse } from '../lib/detresse'
import {
  avancement, chargerFiche, effacerBrouillon, ecrireBrouillon, enregistrerFiche, ErreurAccompagnant, ETAPES,
  ficheComplete, ficheDepuis, lireBrouillon, parler, sansEnCours, type Bloc, type Brouillon, type Fiche, type MessageApi,
} from '../lib/phrases'
import { EncartUrgence } from '../components/EncartUrgence'
import { ErrorText, Page, Spinner } from '../components/ui'

type Bulle = { role: 'membre' | 'accompagnant'; texte: string; formulations?: string[]; etape?: number }
/** Phrase sélectionnée parmi les propositions, ou ouverte dans l'éditeur (edition) */
type Choix = { etape: number; texte: string; edition?: boolean }

const CLE_ARRET = 'teora-phrases-arret'

/**
 * « Mes phrases de méditation » : accord, puis conversation guidée avec l'accompagnant (étape 2 du parcours).
 * Le membre prend le temps qu'il veut : la phrase choisie reste dans un encadré jusqu'à ce qu'il la garde.
 * Chaque phrase gardée est conservée sur le téléphone ; la fiche s'enregistre dans le compte quand les cinq sont prêtes.
 */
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
  const [restants, setRestants] = useState<number | null>(null)
  const [arret, setArret] = useState(() => { try { return sessionStorage.getItem(CLE_ARRET) === '1' } catch { return false } })

  // Phrases gardées (sur ce téléphone), phrase en cours de réflexion, fin de l'exercice
  const [brouillon, setBrouillon] = useState<Brouillon>({ phrases: {} })
  const brouillonRef = useRef<Brouillon>(brouillon)
  const [choix, setChoix] = useState<Choix | null>(null)
  const [fiche, setFiche] = useState<Fiche | null>(null)
  const [enregistree, setEnregistree] = useState(false)
  const finRef = useRef<HTMLDivElement>(null)
  const choixRef = useRef<HTMLDivElement>(null)

  const userId = profile?.id

  useEffect(() => {
    supabase.rpc('phrases_accompagnant_ouvert').then(({ data }) => setOuvert(Boolean(data)), () => setOuvert(false))
    chargerFiche().then((f) => setAUneFiche(Boolean(f)), () => undefined)
  }, [])

  // Reprendre les phrases déjà gardées sur ce téléphone
  useEffect(() => {
    if (!userId) return
    const b = lireBrouillon(userId)
    brouillonRef.current = b
    setBrouillon(b)
    setEtape(avancement(b).prochaine ?? ETAPES.length)
  }, [userId])

  useEffect(() => { finRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [bulles, fiche, enregistree])

  const majBrouillon = (b: Brouillon) => {
    brouillonRef.current = b
    setBrouillon(b)
    if (userId) ecrireBrouillon(userId, b)
  }

  const arreter = () => {
    setArret(true)
    setChoix(null)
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
            <li>{v('Chaque phrase que tu gardes reste sur ton téléphone, pour que rien ne se perde si tu quittes l’écran. Quand tes cinq phrases sont prêtes, ta fiche (l’émotion, ses états d’esprit et tes cinq phrases) est enregistrée dans ton compte.',
              'Chaque phrase que vous gardez reste sur votre téléphone, pour que rien ne se perde si vous quittez l’écran. Quand vos cinq phrases sont prêtes, votre fiche (l’émotion, ses états d’esprit et vos cinq phrases) est enregistrée dans votre compte.')}</li>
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

  /** Fin de l'exercice : la fiche s'enregistre d'elle-même quand elle est complète */
  const recevoirFiche = async (proposee: Fiche) => {
    const b = brouillonRef.current
    majBrouillon({ ...b, emotion: proposee.emotion || b.emotion, etats_esprit: proposee.etats_esprit.length ? proposee.etats_esprit : b.etats_esprit })
    const f = ficheDepuis(brouillonRef.current, proposee)
    setFiche(f)
    if (!userId || !ficheComplete(f)) return
    try {
      await enregistrerFiche(userId, f)
      effacerBrouillon(userId)
      setEnregistree(true)
      setAUneFiche(true)
    } catch {
      // L'enregistrement automatique a échoué : le membre l'enregistre lui-même depuis sa fiche
    }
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
        else if (e.type === 'fiche') void recevoirFiche(e.fiche)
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

  /** Le membre choisit une proposition (ou écrit la sienne) : elle reste affichée, il prend son temps */
  const choisir = (c: Choix) => {
    setChoix(c)
    majBrouillon({ ...brouillonRef.current, enCours: { etape: c.etape, texte: c.texte } })
    if (c.edition) setTimeout(() => choixRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
  }
  const modifierChoix = (texte: string) => {
    if (!choix) return
    const c = { ...choix, texte }
    setChoix(c)
    majBrouillon({ ...brouillonRef.current, enCours: { etape: c.etape, texte: c.texte } })
  }
  const fermerChoix = () => {
    setChoix(null)
    majBrouillon(sansEnCours(brouillonRef.current))
  }

  /** Le membre garde sa phrase : elle est conservée tout de suite, puis l'accompagnant passe à la suite */
  const garder = async () => {
    if (!choix || busy) return
    const texte = choix.texte.trim()
    if (!texte) return
    if (detresse(texte)) { fermerChoix(); arreter(); return }
    const s = ETAPES[choix.etape - 1]
    if (!s) return
    const reste = sansEnCours(brouillonRef.current)
    const b: Brouillon = { ...reste, phrases: { ...reste.phrases, [s.cle]: texte } }
    majBrouillon(b)
    setChoix(null)
    const suivante = avancement(b).prochaine
    if (suivante) setEtape(suivante)
    await envoyer(`Je garde cette phrase pour l’étape ${choix.etape} (${s.nom}) : « ${texte} »`)
  }

  const { gardees, prochaine } = avancement(brouillon)

  const reprendre = () => {
    const deja = ETAPES.filter((s) => brouillon.phrases[s.cle]?.trim())
      .map((s) => `- ${s.nom} : « ${brouillon.phrases[s.cle]!.trim()} »`).join('\n')
    if (brouillon.enCours) setChoix({ ...brouillon.enCours, edition: true })
    if (prochaine) {
      setEtape(prochaine)
      void envoyer(`Bonjour, je reprends la préparation de mes phrases. J’ai déjà gardé :\n${deja}\nReprenons à l’étape ${prochaine} (${ETAPES[prochaine - 1].nom}).`)
    }
  }

  const toutRecommencer = () => {
    if (!window.confirm(v('Effacer les phrases déjà gardées et tout recommencer ?', 'Effacer les phrases déjà gardées et tout recommencer ?'))) return
    if (userId) effacerBrouillon(userId)
    brouillonRef.current = { phrases: {} }
    setBrouillon({ phrases: {} })
    setChoix(null)
    setEtape(1)
  }

  const nomEtape = ETAPES[etape - 1]?.nom ?? ''
  const debut = bulles.length === 0 && !arret && !enregistree

  return (
    <Page back="/meditation" eyebrow="Semaine 2 · avec l’accompagnant" title="Mes phrases de méditation">
      {arret && <EncartUrgence />}

      <div className="card space-y-2 !p-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-medium">Étape {etape}/5 · {nomEtape}</p>
          {aUneFiche && <Link to="/phrases/fiche" className="text-xs underline opacity-70">Ma fiche</Link>}
        </div>
        <div className="flex gap-1.5" aria-hidden>
          {ETAPES.map((s, i) => (
            <span key={s.cle} className={`h-1.5 flex-1 rounded-full ${brouillon.phrases[s.cle]?.trim() || enregistree ? 'bg-or-500' : i === etape - 1 ? 'bg-or-500/40' : 'bg-eau-100 dark:bg-nuit-800'}`} />
          ))}
        </div>
        <p className="text-xs opacity-65">{ETAPES[etape - 1]?.aide}</p>
      </div>

      {/* Les phrases déjà gardées : elles restent sous les yeux du membre */}
      {gardees > 0 && !enregistree && (
        <section className="card space-y-3 !p-4">
          <p className="eyebrow">{v('Mes phrases gardées', 'Mes phrases gardées')} · {gardees}/5</p>
          <ol className="space-y-2">
            {ETAPES.map((s, i) => {
              const p = brouillon.phrases[s.cle]?.trim()
              return (
                <li key={s.cle} className={`text-sm leading-snug ${p ? '' : 'opacity-45'}`}>
                  <span className="font-medium">{i + 1}. {s.nom}</span>
                  {p ? <span className="block font-poesie text-[17px]">« {p} »</span> : <span className="block text-xs">à venir</span>}
                </li>
              )
            })}
          </ol>
          <p className="text-[11px] opacity-60">{v('Gardées sur ce téléphone. Rien ne se perd si tu quittes l’écran.', 'Gardées sur ce téléphone. Rien ne se perd si vous quittez l’écran.')}</p>
          {prochaine === null && !fiche && (
            <button className="btn-primary w-full" onClick={() => nav('/phrases/fiche', { state: { fiche: ficheDepuis(brouillon) } })}>
              {v('Voir et enregistrer ma fiche', 'Voir et enregistrer ma fiche')}
            </button>
          )}
        </section>
      )}

      <div className="space-y-3">
        {debut && gardees === 0 && !brouillon.enCours && (
          <div className="card space-y-3">
            <p className="leading-relaxed">{v('Installe-toi tranquillement, avec ton carnet si tu l’as. L’accompagnant va te poser une question à la fois. Prends ton temps pour répondre : chaque phrase que tu gardes est conservée.',
              'Installez-vous tranquillement, avec votre carnet si vous l’avez. L’accompagnant va vous poser une question à la fois. Prenez votre temps pour répondre : chaque phrase que vous gardez est conservée.')}</p>
            <button className="btn-primary w-full" disabled={busy} onClick={() => envoyer('Bonjour, je voudrais préparer mes cinq phrases de méditation.')}>Commencer</button>
          </div>
        )}
        {debut && (gardees > 0 || brouillon.enCours) && prochaine !== null && (
          <div className="card space-y-3">
            <p className="font-poesie text-2xl">{v('Tu reprends là où tu t’étais arrêté·e', 'Vous reprenez là où vous vous étiez arrêté·e')}</p>
            <p className="text-sm leading-relaxed opacity-80">
              {gardees > 0
                ? v(`Tu as déjà gardé ${gardees} phrase${gardees > 1 ? 's' : ''} sur 5. L’accompagnant reprend à l’étape ${prochaine}.`, `Vous avez déjà gardé ${gardees} phrase${gardees > 1 ? 's' : ''} sur 5. L’accompagnant reprend à l’étape ${prochaine}.`)
                : v('La phrase à laquelle tu réfléchissais t’attend.', 'La phrase à laquelle vous réfléchissiez vous attend.')}
            </p>
            <button className="btn-primary w-full" disabled={busy} onClick={reprendre}>Reprendre à l’étape {prochaine}</button>
            <button className="block w-full text-center text-xs underline opacity-70" disabled={busy} onClick={toutRecommencer}>Tout recommencer</button>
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
                  {b.formulations && i === bulles.length - 1 && !arret && !enregistree && !choix?.edition && (
                    <div className="space-y-2" role="radiogroup" aria-label="Propositions de phrase">
                      {b.formulations.map((f, j) => {
                        const choisie = choix?.texte === f
                        return (
                          <button key={j} role="radio" aria-checked={choisie} disabled={busy} onClick={() => choisir({ etape: b.etape ?? etape, texte: f })}
                            className={`flex w-full items-start gap-3 rounded-2xl border px-4 py-3 text-left text-[15px] leading-snug dark:bg-nuit-800 ${
                              choisie ? 'border-or-500 bg-or-100 ring-2 ring-or-500/60' : 'border-or-500/50 bg-or-100/40'}`}>
                            <span aria-hidden className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${choisie ? 'border-or-500 bg-or-500' : 'border-or-500/60'}`}>
                              {choisie && <span className="h-2 w-2 rounded-full bg-white" />}
                            </span>
                            <span>« {f} »</span>
                          </button>
                        )
                      })}
                      {choix && b.formulations.includes(choix.texte) ? (
                        <>
                          <p className="text-xs leading-relaxed opacity-70">{v('Prends ton temps : relis-la, dis-la à voix haute. Rien ne bouge tant que tu ne l’as pas gardée.', 'Prenez votre temps : relisez-la, dites-la à voix haute. Rien ne bouge tant que vous ne l’avez pas gardée.')}</p>
                          <button className="btn-primary w-full" disabled={busy} onClick={garder}>Garder cette phrase</button>
                          <button className="text-xs underline opacity-70" disabled={busy} onClick={() => choisir({ ...choix, edition: true })}>Modifier avant de la garder</button>
                        </>
                      ) : (
                        <p className="text-xs opacity-65">{v('Sélectionne la phrase qui te ressemble, puis garde-la.', 'Sélectionnez la phrase qui vous ressemble, puis gardez-la.')}</p>
                      )}
                      <button disabled={busy} onClick={() => choisir({ etape: b.etape ?? etape, texte: '', edition: true })} className="block text-xs underline opacity-70">
                        {v('Écrire ma phrase moi-même', 'Écrire ma phrase moi-même')}
                      </button>
                    </div>
                  )}
                </>
              )
              : <p className="whitespace-pre-line leading-relaxed">{b.texte}</p>}
          </div>
        ))}

        {/* La phrase choisie reste là tant que le membre ne l'a pas gardée */}
        {choix?.edition && !arret && !enregistree && (
          <div ref={choixRef} className="card space-y-3 ring-2 ring-or-500/70">
            <p className="eyebrow">{v('Ta phrase', 'Votre phrase')} · étape {choix.etape} · {ETAPES[choix.etape - 1]?.nom}</p>
            <textarea className="input min-h-[6rem] !text-[16px] leading-snug" value={choix.texte} maxLength={600}
              placeholder={v('Écris ta phrase, avec tes mots…', 'Écrivez votre phrase, avec vos mots…')}
              onChange={(e) => modifierChoix(e.target.value)} />
            <p className="text-xs leading-relaxed opacity-70">
              {v('Prends ton temps. Relis-la, dis-la à voix haute, sens si elle te ressemble, ajuste-la si besoin. Elle reste ici tant que tu ne l’as pas gardée.',
                'Prenez votre temps. Relisez-la, dites-la à voix haute, sentez si elle vous ressemble, ajustez-la si besoin. Elle reste ici tant que vous ne l’avez pas gardée.')}
            </p>
            <button className="btn-primary w-full" disabled={busy || !choix.texte.trim()} onClick={garder}>Garder cette phrase</button>
            <div className="flex justify-between gap-3 text-xs">
              <button className="underline opacity-70" disabled={busy}
                onClick={() => { setSaisie(`J’aimerais retravailler cette phrase : « ${choix.texte.trim()} »`); fermerChoix() }}>
                {v('La retravailler avec l’accompagnant', 'La retravailler avec l’accompagnant')}
              </button>
              <button className="underline opacity-70" disabled={busy} onClick={fermerChoix}>Fermer</button>
            </div>
          </div>
        )}

        {enregistree && (
          <div className="card space-y-3 ring-2 ring-or-500/70">
            <p className="font-poesie text-2xl">✓ {v('Ta fiche est enregistrée', 'Votre fiche est enregistrée')}</p>
            <p className="text-sm leading-relaxed opacity-80">{v('Tes cinq phrases sont gardées dans ton compte. Tu peux les relire et les modifier à tout moment.', 'Vos cinq phrases sont gardées dans votre compte. Vous pouvez les relire et les modifier à tout moment.')}</p>
            <Link to="/phrases/meditation" className="btn-primary block w-full text-center">☾ {v('Méditer avec mes phrases', 'Méditer avec mes phrases')}</Link>
            <Link to="/phrases/fiche" className="btn-soft block w-full text-center">{v('Voir ma fiche', 'Voir ma fiche')}</Link>
          </div>
        )}
        {fiche && !enregistree && (
          <div className="card space-y-3 ring-2 ring-or-500/70">
            <p className="font-poesie text-2xl">{v('Ta fiche est prête', 'Votre fiche est prête')}</p>
            <p className="text-sm opacity-80">{v('Relis tes phrases, complète ce qui manque, puis enregistre ta fiche.', 'Relisez vos phrases, complétez ce qui manque, puis enregistrez votre fiche.')}</p>
            <button className="btn-primary w-full" onClick={() => nav('/phrases/fiche', { state: { fiche } })}>{v('Voir et enregistrer ma fiche', 'Voir et enregistrer ma fiche')}</button>
          </div>
        )}
        <div ref={finRef} />
      </div>

      <ErrorText>{error}</ErrorText>

      {bulles.length > 0 && !arret && !fiche && !enregistree && !choix?.edition && (
        <form className="sticky bottom-20 space-y-2 rounded-3xl bg-white/95 p-3 shadow-lg dark:bg-nuit-900"
          onSubmit={(e) => { e.preventDefault(); if (choix) fermerChoix(); void envoyer(saisie) }}>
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
