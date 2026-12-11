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

export const ETAPES: { cle: keyof Fiche; nom: string; aide: string }[] = [
  { cle: 'reconnaissance', nom: 'Reconnaissance', aide: 'L’émotion à démémoriser et la pensée qui l’accompagne' },
  { cle: 'admission', nom: 'Admission', aide: 'Ce que tu as été et ce que tu as caché' },
  { cle: 'declaration', nom: 'Déclaration', aide: 'L’émotion que tu libères, à dire à voix haute' },
  { cle: 'abandon', nom: 'Abandon', aide: 'Remettre cette émotion à la conscience supérieure' },
  { cle: 'gratitude', nom: 'Gratitude', aide: 'Merci, comme si c’était déjà accompli' },
]

export const FICHE_VIDE: Fiche = { emotion: '', etats_esprit: [], reconnaissance: '', admission: '', declaration: '', abandon: '', gratitude: '' }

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
