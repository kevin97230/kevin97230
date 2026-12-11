// Accompagnant « Mes phrases de méditation » (semaine 2 du parcours).
// Le membre converse avec Claude pour préparer ses cinq phrases. Réponse en streaming (SSE).
//   POST { messages: [{ role, content }] }  (l'historique est gardé par l'appli, jamais en base)
// Événements : texte, formulations, fiche, fin, detresse, erreur.
// Rien n'est enregistré ici : la fiche proposée est renvoyée à l'appli, et c'est le membre
// qui l'enregistre. Aucun contenu de conversation n'est journalisé.
import { adminClient, corsHeaders, handler, HttpError, json, requireUser } from '../_shared/utils.ts'
import { type Bloc, converse, type MessageConversation, type OutilConversation } from '../_shared/kituni.ts'
import { detresse } from '../_shared/detresse.ts'

const MESSAGES_PAR_JOUR = 20
const MAX_MESSAGES = 80
const MAX_TEXTE = 2000
const MAX_TOTAL = 60_000

const OUTILS: OutilConversation[] = [
  {
    name: 'proposer_formulations',
    description: 'Montre au membre, sous forme de boutons, une ou deux formulations de sa phrase pour l’étape en cours, tirées de ses propres mots. Le membre choisit, modifie ou écrit la sienne.',
    strict: true,
    input_schema: {
      type: 'object',
      properties: {
        etape: { type: 'integer', enum: [1, 2, 3, 4, 5], description: '1 reconnaissance, 2 admission, 3 déclaration, 4 abandon, 5 gratitude' },
        formulations: { type: 'array', items: { type: 'string' }, description: 'Une ou deux formulations, à la première personne.' },
      },
      required: ['etape', 'formulations'],
      additionalProperties: false,
    },
  },
  {
    name: 'enregistrer_fiche',
    description: 'Quand les cinq phrases sont validées par le membre : transmet sa fiche à l’appli, qui la lui montre pour qu’il la vérifie et l’enregistre lui-même.',
    strict: true,
    input_schema: {
      type: 'object',
      properties: {
        emotion: { type: 'string' },
        etats_esprit: { type: 'array', items: { type: 'string' } },
        reconnaissance: { type: 'string' },
        admission: { type: 'string' },
        declaration: { type: 'string' },
        abandon: { type: 'string' },
        gratitude: { type: 'string' },
      },
      required: ['emotion', 'etats_esprit', 'reconnaissance', 'admission', 'declaration', 'abandon', 'gratitude'],
      additionalProperties: false,
    },
  },
]

function consignesTechniques(tu: boolean): string {
  return [
    '',
    '---',
    'Consignes techniques de l’application (ne les mentionne jamais au membre) :',
    tu
      ? '- Tu tutoies le membre.'
      : '- Ce membre a choisi le vouvoiement : vouvoie-le, même si les consignes ci-dessus disent de tutoyer. Ses phrases restent à la première personne.',
    '- Pour proposer des formulations, appelle l’outil proposer_formulations (numéro de l’étape et une ou deux formulations). Dans ton message, écris seulement une phrase courte, par exemple « Laquelle te ressemble ? Tu peux aussi l’écrire autrement. », sans recopier les formulations : le membre les voit en boutons.',
    '- Quand le membre valide une phrase, passe à l’étape suivante. S’il demande à revenir à une étape précédente, reprends-la avec lui.',
    '- Quand les cinq phrases sont validées, relis-les brièvement puis appelle enregistrer_fiche, avec l’émotion, un ou deux états d’esprit (les pensées qui accompagnent l’émotion) et les cinq phrases exactement telles que le membre les a validées. L’application lui montre alors sa fiche à vérifier et à enregistrer.',
    '- N’écris jamais de nom propre.',
  ].join('\n')
}

/** Ne garde que des blocs connus, de taille raisonnable */
function nettoyer(messages: unknown): MessageConversation[] {
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) throw new HttpError(400, 'Conversation invalide')
  if (JSON.stringify(messages).length > MAX_TOTAL) throw new HttpError(413, 'Conversation trop longue')
  const out: MessageConversation[] = []
  for (const m of messages as Array<Record<string, unknown>>) {
    const role = m.role === 'assistant' ? 'assistant' : m.role === 'user' ? 'user' : null
    if (!role) throw new HttpError(400, 'Conversation invalide')
    const blocs: Bloc[] = []
    const content = typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : Array.isArray(m.content) ? m.content : []
    for (const b of content as Array<Record<string, unknown>>) {
      if (b.type === 'text' && typeof b.text === 'string' && b.text.trim()) blocs.push({ type: 'text', text: b.text.slice(0, MAX_TEXTE) })
      else if (role === 'assistant' && b.type === 'tool_use' && typeof b.id === 'string' && typeof b.name === 'string') blocs.push({ type: 'tool_use', id: b.id, name: b.name, input: b.input ?? {} })
      else if (role === 'user' && b.type === 'tool_result' && typeof b.tool_use_id === 'string') blocs.push({ type: 'tool_result', tool_use_id: b.tool_use_id, content: String(b.content ?? '').slice(0, 200) })
    }
    if (blocs.length === 0) throw new HttpError(400, 'Message vide')
    out.push({ role, content: blocs })
  }
  if (out[out.length - 1].role !== 'user') throw new HttpError(400, 'Conversation invalide')
  return out
}

const texteDe = (m: MessageConversation) =>
  (m.content as Bloc[]).filter((b) => b.type === 'text').map((b) => String(b.text)).join('\n')

const chaine = (v: unknown, max = 600) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

Deno.serve(handler(async (req) => {
  const { client, user } = await requireUser(req)
  const admin = adminClient()

  const { data: ouvert, error: errOuvert } = await client.rpc('phrases_accompagnant_ouvert')
  if (errOuvert) throw new HttpError(500, 'Vérification impossible')
  if (!ouvert) throw new HttpError(403, 'L’accompagnant est ouvert uniquement pendant l’étape 2 du parcours.')

  const { data: profil } = await admin.from('profiles').select('tutoiement, phrases_consent_at').eq('id', user.id).single()
  if (!profil?.phrases_consent_at) throw new HttpError(403, 'Accord du membre manquant')

  const body = await req.json().catch(() => ({}))
  const messages = nettoyer(body.messages)

  const sse = (evenements: Array<Record<string, unknown>>) =>
    new Response(evenements.map((e) => `data: ${JSON.stringify(e)}\n\n`).join(''), {
      headers: { ...corsHeaders, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
    })

  // Détresse : on n'appelle pas Claude, l'exercice s'arrête
  if (messages.some((m) => m.role === 'user' && detresse(texteDe(m)))) return sse([{ type: 'detresse' }])

  const { data: restants, error: errCompte } = await admin.rpc('accompagnant_compter', { p_user: user.id, p_max: MESSAGES_PAR_JOUR })
  if (errCompte) throw new HttpError(500, 'Compteur indisponible')
  if (restants === -1) return json({ error: `Tu as atteint la limite de ${MESSAGES_PAR_JOUR} messages pour aujourd’hui. Tu pourras reprendre demain.`, limite: true }, 429)

  const { data: reglages } = await admin.from('accompagnant_reglages').select('prompt').eq('id', 1).single()
  if (!reglages?.prompt) throw new HttpError(503, 'Le prompt de l’accompagnant n’est pas configuré.')
  const system = reglages.prompt + consignesTechniques(profil.tutoiement !== false)

  const enc = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      const envoyer = (e: Record<string, unknown>) => controller.enqueue(enc.encode(`data: ${JSON.stringify(e)}\n\n`))
      try {
        const r = await converse(system, messages, OUTILS, (delta) => envoyer({ type: 'texte', delta }))
        if (r.stop_reason === 'refusal') {
          envoyer({ type: 'erreur', message: 'L’accompagnant ne peut pas poursuivre cet échange. Tu peux en parler avec TEORA.' })
        } else if (r.stop_reason === 'max_tokens') {
          envoyer({ type: 'erreur', message: 'La réponse a été interrompue. Réessaie.' })
        } else {
          const contenu: Bloc[] = []
          for (const b of r.content) {
            if (b.type === 'text') contenu.push({ type: 'text', text: b.text })
            if (b.type !== 'tool_use') continue
            const input = (b.input ?? {}) as Record<string, unknown>
            contenu.push({ type: 'tool_use', id: b.id, name: b.name, input })
            if (b.name === 'proposer_formulations') {
              const etape = Number(input.etape)
              const formulations = (Array.isArray(input.formulations) ? input.formulations : []).map((f) => chaine(f)).filter(Boolean).slice(0, 2)
              if (etape >= 1 && etape <= 5 && formulations.length) envoyer({ type: 'formulations', id: b.id, etape, formulations })
            } else if (b.name === 'enregistrer_fiche') {
              const fiche = {
                emotion: chaine(input.emotion, 200),
                etats_esprit: (Array.isArray(input.etats_esprit) ? input.etats_esprit : []).map((e) => chaine(e, 300)).filter(Boolean).slice(0, 5),
                reconnaissance: chaine(input.reconnaissance), admission: chaine(input.admission), declaration: chaine(input.declaration),
                abandon: chaine(input.abandon), gratitude: chaine(input.gratitude),
              }
              envoyer({ type: 'fiche', id: b.id, fiche })
            }
          }
          envoyer({ type: 'fin', content: contenu, restants })
        }
      } catch (e) {
        // Journal : le type d'erreur seulement, jamais le contenu
        console.error('accompagnant-phrases', e instanceof HttpError ? `${e.status} ${e.message}` : (e as Error)?.name ?? 'erreur')
        envoyer({ type: 'erreur', message: e instanceof HttpError ? e.message : 'L’accompagnant ne répond pas. Réessaie dans un instant.' })
      } finally {
        controller.close()
      }
    },
  })
  return new Response(stream, { headers: { ...corsHeaders, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' } })
}))
