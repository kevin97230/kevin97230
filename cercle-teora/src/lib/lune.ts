// Phases de la Lune, calculées dans l'appli (formules de Jean Meeus, « Astronomical Algorithms »,
// ch. 25 et 47, termes principaux : précision ~0,1°, soit quelques minutes sur l'heure d'une phase).
// Vérifié contre Swiss Ephemeris (moteur KI-NTUNI).

const RAD = Math.PI / 180
const norm = (x: number) => ((x % 360) + 360) % 360
const sin = (d: number) => Math.sin(d * RAD)

/** Jour julien (UT) d'une date JavaScript */
export const julianDay = (d: Date) => d.getTime() / 86400000 + 2440587.5

/** Longitudes écliptiques apparentes approchées du Soleil et de la Lune (degrés) */
export function sunMoon(jd: number): { sun: number; moon: number } {
  const T = (jd - 2451545) / 36525
  const M = norm(357.5291092 + 35999.0502909 * T)
  const L0 = norm(280.46646 + 36000.76983 * T)
  const C = (1.914602 - 0.004817 * T) * sin(M) + 0.019993 * sin(2 * M) + 0.000289 * sin(3 * M)
  const sun = norm(L0 + C - 0.00569)

  const Lp = norm(218.3164477 + 481267.88123421 * T)
  const D = norm(297.8501921 + 445267.1114034 * T)
  const Mp = norm(134.9633964 + 477198.8675055 * T)
  const F = norm(93.272095 + 483202.0175233 * T)
  const E = 1 - 0.002516 * T
  const moon = norm(Lp
    + 6.288774 * sin(Mp) + 1.274027 * sin(2 * D - Mp) + 0.658314 * sin(2 * D) + 0.213618 * sin(2 * Mp)
    - 0.185116 * E * sin(M) - 0.114332 * sin(2 * F) + 0.058793 * sin(2 * D - 2 * Mp)
    + 0.057066 * E * sin(2 * D - M - Mp) + 0.053322 * sin(2 * D + Mp) + 0.045758 * E * sin(2 * D - M)
    - 0.040923 * E * sin(M - Mp) - 0.03472 * sin(D) - 0.030383 * E * sin(M + Mp)
    + 0.015327 * sin(2 * D - 2 * F) - 0.012528 * sin(Mp + 2 * F) + 0.01098 * sin(Mp - 2 * F)
    + 0.010675 * sin(4 * D - Mp) + 0.010034 * sin(3 * Mp) + 0.008548 * sin(4 * D - 2 * Mp)
    - 0.007888 * E * sin(2 * D + M - Mp) - 0.006766 * E * sin(2 * D + M) - 0.005163 * sin(D - Mp)
    + 0.004987 * E * sin(D + M) + 0.004036 * E * sin(2 * D - M + Mp) + 0.003994 * sin(2 * D + 2 * Mp)
    + 0.003861 * sin(4 * D) + 0.003665 * sin(2 * D - 3 * Mp))
  return { sun, moon }
}

/** Écart Lune − Soleil (0 = nouvelle lune, 180 = pleine lune) */
export const elongation = (jd: number) => { const { sun, moon } = sunMoon(jd); return norm(moon - sun) }

export type PhaseId = 'nouvelle' | 'premier_croissant' | 'premier_quartier' | 'gibbeuse_croissante'
  | 'pleine' | 'gibbeuse_decroissante' | 'dernier_quartier' | 'dernier_croissant'

export const PHASES: Record<PhaseId, { nom: string; symbole: string; principale: boolean }> = {
  nouvelle:              { nom: 'Nouvelle lune',         symbole: '🌑', principale: true },
  premier_croissant:     { nom: 'Premier croissant',     symbole: '🌒', principale: false },
  premier_quartier:      { nom: 'Premier quartier',      symbole: '🌓', principale: true },
  gibbeuse_croissante:   { nom: 'Gibbeuse croissante',   symbole: '🌔', principale: false },
  pleine:                { nom: 'Pleine lune',           symbole: '🌕', principale: true },
  gibbeuse_decroissante: { nom: 'Gibbeuse décroissante', symbole: '🌖', principale: false },
  dernier_quartier:      { nom: 'Dernier quartier',      symbole: '🌗', principale: true },
  dernier_croissant:     { nom: 'Dernier croissant',     symbole: '🌘', principale: false },
}
export const PHASE_ORDER = Object.keys(PHASES) as PhaseId[]

const PRINCIPALES: Array<[number, PhaseId]> = [[0, 'nouvelle'], [90, 'premier_quartier'], [180, 'pleine'], [270, 'dernier_quartier']]
const ENTRE: PhaseId[] = ['premier_croissant', 'gibbeuse_croissante', 'gibbeuse_decroissante', 'dernier_croissant']

/**
 * Phase d'un jour civil (fuseau à décalage fixe, en heures ; Martinique = −4).
 * Une phase principale (nouvelle, quartiers, pleine) s'affiche le jour où elle a lieu,
 * avec son heure locale ; les autres jours portent la phase intermédiaire en cours.
 */
export function phaseDuJour(iso: string, offsetHours = -4): { id: PhaseId; heure?: string } {
  const start = Date.parse(`${iso}T00:00:00Z`) - offsetHours * 3600000
  const jd0 = julianDay(new Date(start)), jd1 = jd0 + 1
  const e0 = elongation(jd0), e1 = elongation(jd1)
  const span = norm(e1 - e0) // ~12,2° par jour
  for (const [angle, id] of PRINCIPALES) {
    const d = norm(angle - e0)
    if (d < span) {
      // heure de la phase : dichotomie sur l'écart signé à l'angle visé
      const g = (jd: number) => ((elongation(jd) - angle + 540) % 360) - 180
      let a = jd0, b = jd1
      for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (g(m) < 0) a = m; else b = m }
      const t = new Date(((a + b) / 2 - 2440587.5) * 86400000 + offsetHours * 3600000)
      return { id, heure: `${String(t.getUTCHours()).padStart(2, '0')}h${String(t.getUTCMinutes()).padStart(2, '0')}` }
    }
  }
  return { id: ENTRE[Math.floor(norm(e0 + span / 2) / 90)] }
}
