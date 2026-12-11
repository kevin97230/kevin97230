// Détection simple de mots de détresse (même liste que supabase/functions/_shared/detresse.ts).
// Un seul mot suffit : l'exercice s'arrête et les numéros d'urgence s'affichent.
const MOTS = [
  'suicid', 'me tuer', 'me suicider', 'en finir', 'mettre fin a mes jours', 'mettre fin a ma vie',
  'me faire du mal', 'me blesser', 'me scarifier', 'me mutiler', 'envie de mourir', 'veux mourir',
  'plus envie de vivre', 'pas envie de vivre', 'disparaitre pour toujours', 'me jeter sous', 'me pendre',
  'overdose', 'on me frappe', 'il me frappe', 'elle me frappe', 'me bat ', 'viol', 'abus sexuel', 'agression sexuelle',
]

function normaliser(t: string): string {
  return ` ${t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' ').replace(/\s+/g, ' ')} `
}

export function detresse(texte: string): boolean {
  const t = normaliser(texte)
  return MOTS.some((m) => t.includes(m))
}
