// Ki-Tuni : moteur de calcul KI-NTUNI, sources tirées des cours, rédaction par Claude.
import Anthropic from 'npm:@anthropic-ai/sdk@1.12.0'
import type { SupabaseClient } from 'jsr:@supabase/supabase-js@2'
import { HttpError } from './utils.ts'

// ---------------------------------------------------------------------
// Signes ↔ Mvila et astres ↔ Mpinanza (correspondances.json du dépôt ki-ntuni,
// sources : « 03 - Les bases de l'analyse des Mvila » p.4 ; « 04 - Les Mpina-Nza » p.9 ; cours 11 p.2)
// ---------------------------------------------------------------------
export const MVILA: Record<string, { signe: string; luvila: string; animal: string; element: string }> = {
  aries:       { signe: 'Bélier',     luvila: 'Ngo',       animal: 'Léopard',     element: 'Tiya (feu)' },
  taurus:      { signe: 'Taureau',    luvila: 'Mpakassa',  animal: 'Buffle',      element: 'Nto (terre)' },
  gemini:      { signe: 'Gémeaux',    luvila: 'Zeba',      animal: 'Zèbre',       element: 'Mpi (air)' },
  cancer:      { signe: 'Cancer',     luvila: 'Nguvu',     animal: 'Hippopotame', element: 'Masa (eau)' },
  leo:         { signe: 'Lion',       luvila: 'Nkosi',     animal: 'Lion',        element: 'Tiya (feu)' },
  virgo:       { signe: 'Vierge',     luvila: 'Mfuluputu', animal: 'Dromadaire',  element: 'Nto (terre)' },
  libra:       { signe: 'Balance',    luvila: 'Kwango',    animal: 'Girafe',      element: 'Mpi (air)' },
  scorpio:     { signe: 'Scorpion',   luvila: 'Nzau',      animal: 'Éléphant',    element: 'Masa (eau)' },
  sagittarius: { signe: 'Sagittaire', luvila: 'Ngo-mvudi', animal: 'Guépard',     element: 'Tiya (feu)' },
  capricorn:   { signe: 'Capricorne', luvila: 'Mbambi',    animal: 'Rhinocéros',  element: 'Nto (terre)' },
  aquarius:    { signe: 'Verseau',    luvila: 'Kimpiti',   animal: 'Antilope',    element: 'Mpi (air)' },
  pisces:      { signe: 'Poissons',   luvila: 'Ngandu',    animal: 'Crocodile',   element: 'Masa (eau)' },
}
export const MVILA_KEYS = Object.keys(MVILA)

export const MPINANZA: Record<string, string> = {
  sun: 'Ntangu', moon: 'Ngonda', mercury: 'Hangia', venus: 'Kazayu', mars: 'Kavita',
  jupiter: 'Kizaka', saturn: 'Kimbenza', uranus: 'Lukazi', neptune: 'Nepitu', pluto: 'Nengilu',
  north_node: 'Sukula', south_node: 'Mfuka', asc: 'Ascendant', mc: 'Milieu du Ciel',
}

/** Noms occidentaux (base des messages) */
export const ASTRE_FR: Record<string, string> = {
  sun: 'Soleil', moon: 'Lune', mercury: 'Mercure', venus: 'Vénus', mars: 'Mars',
  jupiter: 'Jupiter', saturn: 'Saturne', uranus: 'Uranus', neptune: 'Neptune', pluto: 'Pluton',
  north_node: 'Nœud Nord', south_node: 'Nœud Sud', asc: 'Ascendant', mc: 'Milieu du Ciel',
}

const ASPECTS_FR: Record<string, string> = {
  conjunction: 'conjonction', opposition: 'opposition', trine: 'trigone', square: 'carré',
  sextile: 'sextile', quincunx: 'quinconce', semisextile: 'semi-sextile', semisquare: 'semi-carré',
  sesquiquadrate: 'sesqui-carré', quintile: 'quintile', biquintile: 'biquintile',
}

/** Lieu de référence du ciel collectif : Fort-de-France, à midi heure de Martinique */
export const MARTINIQUE = { latitude: 14.6037, longitude: -61.0742, tz: 'America/Martinique' }
export const skyUtc = (day: string) => `${day}T16:00:00Z` // 12:00 AST (UTC-4, sans heure d'été)

// ---------------------------------------------------------------------
// Moteur de calcul KI-NTUNI (calc-service, Swiss Ephemeris)
// ---------------------------------------------------------------------
export async function calc<T = Record<string, unknown>>(path: string, body: unknown): Promise<T> {
  const url = Deno.env.get('CALC_URL'), key = Deno.env.get('CALC_KEY')
  if (!url || !key) throw new HttpError(503, 'Le moteur de calcul n’est pas encore relié (CALC_URL / CALC_KEY).')
  // Le service gratuit de Render se met en veille : le premier appel peut prendre ~1 min
  const res = await fetch(url.replace(/\/$/, '') + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Service-Key': key },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = (data as { error?: { message?: string }; detail?: unknown }).error?.message ?? JSON.stringify((data as { detail?: unknown }).detail ?? data)
    throw new HttpError(res.status >= 500 ? 502 : 400, `Moteur de calcul : ${msg}`)
  }
  return data as T
}

type Body = { id: string; name_fr: string; sign: string; pos_in_sign_dm: string; retrograde?: boolean; house?: number; natal_house?: number }
type Aspect = { a: string; b: string; type: string; orb: number; applying?: boolean | null }

// Occidental d'abord, équivalent Ki-Tuni entre parenthèses
const pos = (b: Body) => {
  const nom = ASTRE_FR[b.id] ?? b.name_fr
  const ki = MPINANZA[b.id] && MPINANZA[b.id] !== nom ? ` [Ki-Tuni : ${MPINANZA[b.id]}]` : ''
  const sg = MVILA[b.sign] ? `${MVILA[b.sign].signe} [Mvila : ${MVILA[b.sign].luvila}]` : b.sign
  return `${nom}${ki} à ${b.pos_in_sign_dm} ${sg}${b.retrograde ? ', rétrograde' : ''}`
}
const nameOf = (id: string) => ASTRE_FR[id] ?? MPINANZA[id] ?? id

/** Résumé lisible du ciel du jour (pour la rédaction) */
export function describeSky(sky: Record<string, unknown>): string {
  const bodies = (sky.bodies as Body[]) ?? []
  const nodes = (sky.nodes as Body[]) ?? []
  const aspects = ((sky.aspects as Aspect[]) ?? []).filter((a) => !['asc', 'mc', 'dsc', 'fc'].includes(a.a) && !['asc', 'mc', 'dsc', 'fc'].includes(a.b))
    .sort((x, y) => x.orb - y.orb).slice(0, 10)
  const cycles = sky.cycles as Record<string, { nom_etoile?: string; nom_phase?: string }> | undefined
  return [
    'Positions (zodiaque tropical) :',
    ...bodies.map((b) => '- ' + pos(b)),
    ...nodes.map((n) => '- ' + pos(n)),
    'Aspects les plus serrés entre astres :',
    ...aspects.map((a) => `- ${nameOf(a.a)} ${ASPECTS_FR[a.type] ?? a.type} ${nameOf(a.b)} (orbe ${a.orb.toFixed(1)}°${a.applying ? ', en formation' : ''})`),
    ...(cycles?.mercury?.nom_phase ? [`Cycle de Hangia : ${cycles.mercury.nom_phase}`] : []),
    ...(cycles?.venus?.nom_phase ? [`Cycle de Kazayu : ${cycles.venus.nom_phase}`] : []),
  ].join('\n')
}

/** Résumé des transits du jour sur un thème natal */
export function describeTransits(tr: Record<string, unknown>, natal: Record<string, unknown>): { text: string; list: unknown[] } {
  const asp = ((tr.aspects_to_natal as Aspect[]) ?? []).sort((x, y) => x.orb - y.orb).slice(0, 8)
  const natalBodies = (natal.bodies as Body[]) ?? []
  const angles = natal.angles as { reliable?: boolean; asc?: { sign: string } } | undefined
  const sun = natalBodies.find((b) => b.id === 'sun'), moon = natalBodies.find((b) => b.id === 'moon')
  const text = [
    'Repères du thème natal :',
    ...(sun ? ['- ' + pos(sun)] : []),
    ...(moon ? ['- ' + pos(moon)] : []),
    angles?.reliable && angles.asc ? `- Ascendant en ${MVILA[angles.asc.sign]?.luvila} (${MVILA[angles.asc.sign]?.signe})` : '- Heure de naissance inconnue : ascendant et maisons non utilisables',
    'Transits du jour (astre du jour → astre natal) :',
    ...(asp.length ? asp.map((a) => `- ${nameOf(a.a)} du jour en ${ASPECTS_FR[a.type] ?? a.type} avec ${nameOf(a.b)} natal (orbe ${a.orb.toFixed(1)}°${a.applying ? ', en formation' : ''})`) : ['- Aucun transit serré aujourd’hui']),
  ].join('\n')
  return { text, list: asp }
}

// ---------------------------------------------------------------------
// Sources : extraits des cours Ki-Tuni (base de connaissances de TEORA)
// ---------------------------------------------------------------------
export type Extrait = { cours: string; page: number; texte: string; scanne: boolean }

export async function gatherSources(admin: SupabaseClient, terms: string[], max = 14): Promise<Extrait[]> {
  const seen = new Set<string>(), out: Extrait[] = []
  for (const q of [...new Set(terms)]) {
    const { data } = await admin.rpc('search_kituni', { q, k: 3 })
    for (const r of (data ?? []) as Array<{ course_title: string; page: number; content: string; scanned: boolean }>) {
      const key = r.course_title + '#' + r.page
      if (seen.has(key)) continue
      seen.add(key)
      out.push({ cours: r.course_title, page: r.page, texte: r.content.replace(/\s+/g, ' ').slice(0, 1500), scanne: r.scanned })
      if (out.length >= max) return out
    }
  }
  return out
}

export function termsForSky(sky: Record<string, unknown>): string[] {
  const bodies = (sky.bodies as Body[]) ?? []
  const t: string[] = []
  for (const b of bodies.slice(0, 7)) { if (MPINANZA[b.id]) t.push(MPINANZA[b.id]); if (MVILA[b.sign]) t.push(MVILA[b.sign].luvila) }
  return t
}

// ---------------------------------------------------------------------
// Rédaction par Claude
// ---------------------------------------------------------------------
export const MODEL = 'claude-opus-5-5'

export type Reglages = { style_examples: string; consignes: string }

export function systemPrompt(r: Reglages): string {
  return [
    'Tu écris, au nom de TEORA (Centre TEORA, Martinique), les messages du « ciel du jour » de l’appli Tulu-Sonmèy.',
    'La base est l’astrologie occidentale : signes, planètes, aspects et transits, avec leurs significations classiques, que tu connais. Pour TEORA, le Ki-Tuni (astrologie kongo) en est la même lecture vue d’Afrique : il vient agrémenter le message, pas le remplacer.',
    '',
    'Règles :',
    '- Écris d’abord une vraie lecture astrologique du jour, vivante et variée : ce que le ciel met en mouvement, l’ambiance, une invitation concrète.',
    '- Agrémente avec le Ki-Tuni de temps en temps, pas à chaque phrase : un nom de Mvila ou de Mpinanza, une image ou une idée tirée des extraits de cours fournis. Environ un message sur deux suffit ; certains peuvent rester purement occidentaux.',
    '- Les noms Ki-Tuni fournis entre crochets sont des équivalences sûres : tu peux les employer tels quels. Pour tout le reste du Ki-Tuni (sens, règles, valeurs, rituels), n’utilise que ce qui figure dans les extraits fournis : n’invente aucune correspondance kongo.',
    '- Les positions et les aspects sont fournis : ne calcule rien et ne modifie aucune position.',
    '- Tutoiement sauf mention contraire. 60 à 100 mots par message. Pas de titre, pas de liste, pas d’émoji. Varie les formulations d’un message à l’autre.',
    '- Aucune prédiction inquiétante (maladie, accident, mort, rupture certaine), aucun conseil médical, financier ou juridique. Invite plutôt à observer, ressentir, agir avec conscience.',
    '- Les extraits marqués « scanné » viennent de diapositives reconnues automatiquement : ne t’en sers que si le sens est clair.',
    '- Intègre le Ki-Tuni naturellement, sans formules comme « les cours enseignent » ou « le Ki-Tuni dit ».',
    '- Dans « sources », indique chaque extrait de cours dont tu reprends une idée (titre et page) ; laisse la liste vide seulement si le message n’en utilise aucun.',
    r.consignes.trim() ? `\nConsignes de TEORA :\n${r.consignes.trim()}` : '',
    r.style_examples.trim() ? `\nExemples écrits par TEORA (imite ce ton et cette longueur, pas leur contenu) :\n${r.style_examples.trim()}` : '',
  ].join('\n')
}

export function systemPoesie(r: Reglages): string {
  return [
    'Tu choisis, pour TEORA (Centre TEORA, Martinique), les deux poésies du jour de l’appli Tulu-Sonmèy : une pour le matin, une pour le soir.',
    'Tu ne composes rien : tu choisis de vrais poèmes d’auteurs, en résonance avec le ciel du jour lu en astrologie occidentale (la phase et le signe de la Lune, le signe du Soleil, les aspects marquants) : lumière, mer, vent, aube, nuit, étoiles, élan ou repos.',
    '',
    'Règles :',
    '- Matin : un poème pour le réveil, qui aide à ouvrir et traverser la journée.',
    '- Soir : un poème pour fermer la journée et entrer dans le monde de la nuit.',
    '- Uniquement des auteurs du domaine public (morts depuis plus de 70 ans) : par exemple Hugo, Baudelaire, Verlaine, Rimbaud, Nerval, Lamartine, Desbordes-Valmore, Apollinaire, Rilke ou Tagore en traduction ancienne, Rûmî, les haïkistes japonais classiques… Jamais d’auteur récent.',
    '- Recopie le poème exactement, vers par vers, un vers par ligne, strophes séparées par une ligne vide. Ne choisis que des poèmes que tu connais mot pour mot ; au moindre doute sur un vers, choisis-en un autre, plus célèbre.',
    '- Si le poème dépasse 30 vers, donne un extrait d’un seul tenant et indique « extrait ».',
    '- Évite les poèmes sombres (mort, deuil, désespoir) et ne reprends aucun poème de la liste « déjà choisis ».',
    '- « lien » : une phrase simple et douce (20 à 35 mots, tutoiement) qui relie le poème au ciel du jour, sans jargon ni degrés.',
    r.consignes.trim() ? `\nConsignes de TEORA :\n${r.consignes.trim()}` : '',
  ].join('\n')
}

export function formatSources(s: Extrait[]): string {
  return s.map((e, i) => `[${i + 1}] « ${e.cours} », page ${e.page}${e.scanne ? ' (scanné)' : ''} :\n${e.texte}`).join('\n\n')
}

const SOURCE_SCHEMA = {
  type: 'array',
  items: {
    type: 'object',
    properties: { cours: { type: 'string' }, page: { type: 'integer' } },
    required: ['cours', 'page'],
    additionalProperties: false,
  },
}

export const MVILA_SCHEMA = {
  type: 'object',
  properties: {
    messages: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          mvila: { type: 'string', enum: MVILA_KEYS },
          texte: { type: 'string' },
          sources: SOURCE_SCHEMA,
        },
        required: ['mvila', 'texte', 'sources'],
        additionalProperties: false,
      },
    },
  },
  required: ['messages'],
  additionalProperties: false,
}

export const PERSONNEL_SCHEMA = {
  type: 'object',
  properties: { texte: { type: 'string' }, sources: SOURCE_SCHEMA },
  required: ['texte', 'sources'],
  additionalProperties: false,
}

const POEME = {
  type: 'object',
  properties: {
    auteur: { type: 'string' }, titre: { type: 'string' }, recueil: { type: 'string' },
    extrait: { type: 'boolean' }, texte: { type: 'string' }, lien: { type: 'string' },
  },
  required: ['auteur', 'titre', 'recueil', 'extrait', 'texte', 'lien'],
  additionalProperties: false,
}
export const POESIES_SCHEMA = {
  type: 'object',
  properties: { matin: POEME, soir: POEME },
  required: ['matin', 'soir'],
  additionalProperties: false,
}

/** Un appel à Claude, réponse JSON conforme au schéma (sorties structurées) */
export async function redige<T>(system: string, user: string, schema: Record<string, unknown>): Promise<T> {
  if (!Deno.env.get('ANTHROPIC_API_KEY')) throw new HttpError(503, 'La clé de l’API Claude n’est pas encore enregistrée (ANTHROPIC_API_KEY).')
  const client = new Anthropic()
  let response
  try {
    response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
      system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: user }],
    })
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new HttpError(503, 'La clé de l’API Claude est refusée.')
    if (e instanceof Anthropic.RateLimitError) throw new HttpError(503, 'Limite de l’API Claude atteinte, réessaie plus tard.')
    if (e instanceof Anthropic.APIError) throw new HttpError(502, `API Claude : ${e.message}`)
    throw e
  }
  if (response.stop_reason === 'refusal') throw new HttpError(502, 'Claude a décliné cette rédaction.')
  if (response.stop_reason === 'max_tokens') throw new HttpError(502, 'Réponse de Claude incomplète.')
  const text = response.content.filter((b) => b.type === 'text').map((b) => (b as { text: string }).text).join('')
  try { return JSON.parse(text) as T } catch { throw new HttpError(502, 'Réponse de Claude illisible.') }
}

// ---------------------------------------------------------------------------
// Conversation en streaming avec outils (accompagnant « Mes phrases de méditation »).
// Même SDK, même modèle et même clé que redige().
export type Bloc = { type: string; [k: string]: unknown }
export type MessageConversation = { role: 'user' | 'assistant'; content: string | Bloc[] }
export type OutilConversation = { name: string; description: string; strict?: boolean; input_schema: Record<string, unknown> }

export async function converse(
  system: string,
  messages: MessageConversation[],
  tools: OutilConversation[],
  onText: (delta: string) => void,
): Promise<{ content: Bloc[]; stop_reason: string | null }> {
  if (!Deno.env.get('ANTHROPIC_API_KEY')) throw new HttpError(503, 'La clé de l’API Claude n’est pas encore enregistrée (ANTHROPIC_API_KEY).')
  const client = new Anthropic()
  try {
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
      tools: tools as never,
      messages: messages as never,
    })
    stream.on('text', onText)
    const m = await stream.finalMessage()
    return { content: m.content as unknown as Bloc[], stop_reason: m.stop_reason }
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new HttpError(503, 'La clé de l’API Claude est refusée.')
    if (e instanceof Anthropic.RateLimitError) throw new HttpError(503, 'Limite de l’API Claude atteinte, réessaie plus tard.')
    if (e instanceof Anthropic.APIError) throw new HttpError(502, `API Claude : ${e.status ?? ''}`)
    throw e
  }
}
