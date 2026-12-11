import { supabase } from './supabase'

/** « Mes phrases de méditation » : la fiche du membre (semaine 2 du parcours) */
export type Fiche = {
  emotion: string
  etats_esprit: string[]
  reconnaissance: string
  admission: string
  declaration: string
  abandon: string
  gratitude: string
}

export type FicheRow = Fiche & { id: string; user_id: string; programme_week: number; updated_at: string }

export type ClePhrase = 'reconnaissance' | 'admission' | 'declaration' | 'abandon' | 'gratitude'

/** Les cinq phrases, dans l'ordre du déroulé de la méditation de la semaine 2 */
export const ETAPES: { cle: ClePhrase; nom: string; aide: string }[] = [
  { cle: 'reconnaissance', nom: 'Reconnaissance', aide: 'L’émotion à démémoriser, ce qu’elle fait dans le corps et l’état d’esprit familier qu’elle installe' },
  { cle: 'admission', nom: 'Admission', aide: 'Ce que tu as été, le mot qui complète « j’ai été… », et ce que tu as caché' },
  { cle: 'declaration', nom: 'Déclaration', aide: 'L’émotion à dire à voix haute pour la libérer du corps' },
  { cle: 'abandon', nom: 'Abandon', aide: 'Ce que tu remets à l’esprit infini : « je vous donne mes… »' },
  { cle: 'gratitude', nom: 'Gratitude', aide: 'Merci, comme si c’était déjà accompli' },
]

export const FICHE_VIDE: Fiche = { emotion: '', etats_esprit: [], reconnaissance: '', admission: '', declaration: '', abandon: '', gratitude: '' }

// --- Brouillon : les phrases déjà gardées, conservées sur ce téléphone ------------------
// La conversation n'est jamais enregistrée. Seules les phrases que le membre a gardées
// restent sur l'appareil, pour que rien ne se perde s'il quitte l'écran. Le brouillon est
// effacé dès que la fiche est enregistrée dans son compte.

export type Brouillon = {
  phrases: Partial<Record<ClePhrase, string>>
  emotion?: string
  etats_esprit?: string[]
  /** La phrase à laquelle le membre réfléchit, pas encore gardée */
  enCours?: { etape: number; texte: string }
}

/** Le brouillon sans la phrase en cours de réflexion */
export function sansEnCours(b: Brouillon): Brouillon {
  const { phrases, emotion, etats_esprit } = b
  return { phrases, emotion, etats_esprit }
}

const cleBrouillon = (userId: string) => `teora-phrases-brouillon:${userId}`

export function lireBrouillon(userId: string): Brouillon {
  try {
    const b = JSON.parse(localStorage.getItem(cleBrouillon(userId)) ?? 'null') as Brouillon | null
    if (b && typeof b === 'object' && b.phrases && typeof b.phrases === 'object') return b
  } catch { /* stockage indisponible ou illisible */ }
  return { phrases: {} }
}

export function ecrireBrouillon(userId: string, b: Brouillon): void {
  try { localStorage.setItem(cleBrouillon(userId), JSON.stringify(b)) } catch { /* stockage indisponible */ }
}

export function effacerBrouillon(userId: string): void {
  try { localStorage.removeItem(cleBrouillon(userId)) } catch { /* rien */ }
}

/** Nombre de phrases gardées, et la première étape (1 à 5) qui n'a pas encore sa phrase */
export function avancement(b: Brouillon): { gardees: number; prochaine: number | null } {
  const gardees = ETAPES.filter((s) => b.phrases[s.cle]?.trim()).length
  const i = ETAPES.findIndex((s) => !b.phrases[s.cle]?.trim())
  return { gardees, prochaine: i === -1 ? null : i + 1 }
}

/** Fiche finale : les phrases gardées par le membre priment sur celles que l'accompagnant a relues */
export function ficheDepuis(b: Brouillon, proposee?: Fiche | null): Fiche {
  const f: Fiche = { ...(proposee ?? FICHE_VIDE) }
  for (const s of ETAPES) {
    const gardee = b.phrases[s.cle]?.trim()
    if (gardee) f[s.cle] = gardee
  }
  if (!f.emotion.trim() && b.emotion) f.emotion = b.emotion
  if (f.etats_esprit.length === 0 && b.etats_esprit) f.etats_esprit = b.etats_esprit
  return f
}

export const ficheComplete = (f: Fiche) => Boolean(f.emotion.trim()) && ETAPES.every((s) => f[s.cle].trim())

export async function chargerFiche(): Promise<FicheRow | null> {
  const { data } = await supabase.from('meditation_phrases').select('*').eq('programme_week', 2).maybeSingle()
  return (data as FicheRow | null) ?? null
}

export async function enregistrerFiche(userId: string, f: Fiche): Promise<void> {
  const ligne = {
    user_id: userId, programme_week: 2,
    emotion: f.emotion.trim(), etats_esprit: f.etats_esprit.map((e) => e.trim()).filter(Boolean),
    reconnaissance: f.reconnaissance.trim(), admission: f.admission.trim(), declaration: f.declaration.trim(),
    abandon: f.abandon.trim(), gratitude: f.gratitude.trim(),
  }
  const { error } = await supabase.from('meditation_phrases').upsert(ligne, { onConflict: 'user_id,programme_week' })
  if (error) throw new Error('La fiche n’a pas pu être enregistrée. Vérifie que chaque phrase est remplie.')
}

export async function supprimerFiche(): Promise<void> {
  const { error } = await supabase.from('meditation_phrases').delete().eq('programme_week', 2)
  if (error) throw new Error('La fiche n’a pas pu être supprimée.')
}

// --- Conversation avec l'accompagnant (streaming) ---------------------------------------

export type Bloc =
  | { type: 'text'; text: string }
  | { type: 'tool_use'; id: string; name: string; input: unknown }
  | { type: 'tool_result'; tool_use_id: string; content: string }
export type MessageApi = { role: 'user' | 'assistant'; content: Bloc[] }

export type Evenement =
  | { type: 'texte'; delta: string }
  | { type: 'formulations'; id: string; etape: number; formulations: string[] }
  | { type: 'fiche'; id: string; fiche: Fiche }
  | { type: 'fin'; content: Bloc[]; restants: number }
  | { type: 'detresse' }
  | { type: 'erreur'; message: string }

export class ErreurAccompagnant extends Error {
  constructor(message: string, public limite = false, public ferme = false) { super(message) }
}

export async function parler(messages: MessageApi[], onEvent: (e: Evenement) => void, signal?: AbortSignal): Promise<void> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new ErreurAccompagnant('Tu n’es plus connecté·e.')
  const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/accompagnant-phrases`
  const r = await fetch(url, {
    method: 'POST', signal,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, apikey: import.meta.env.VITE_SUPABASE_ANON_KEY },
    body: JSON.stringify({ messages }),
  })
  if (!r.ok || !r.body) {
    const j = await r.json().catch(() => ({})) as { error?: string; limite?: boolean }
    throw new ErreurAccompagnant(j.error ?? 'L’accompagnant ne répond pas. Réessaie dans un instant.', Boolean(j.limite), r.status === 403)
  }
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader()
  let tampon = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    tampon += value
    let i
    while ((i = tampon.indexOf('\n\n')) >= 0) {
      const bloc = tampon.slice(0, i)
      tampon = tampon.slice(i + 2)
      const ligne = bloc.split('\n').find((l) => l.startsWith('data: '))
      if (ligne) {
        try { onEvent(JSON.parse(ligne.slice(6)) as Evenement) } catch { /* bloc illisible ignoré */ }
      }
    }
  }
}
