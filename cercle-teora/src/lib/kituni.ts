// Repères Ki-Tuni affichés dans l'appli (mêmes données que supabase/functions/_shared/kituni.ts).
// Source : « 03 - Les bases de l'analyse des Mvila » p.4 ; « 02 - Introduction aux 12 Mvila Kongo » p.6-13.
export const MVILA: Record<string, { signe: string; luvila: string; animal: string; element: string; dates: string }> = {
  aries:       { signe: 'Bélier',     luvila: 'Ngo',       animal: 'Léopard',     element: 'Tiya (feu)',  dates: '21 mars – 19 avril' },
  taurus:      { signe: 'Taureau',    luvila: 'Mpakassa',  animal: 'Buffle',      element: 'Nto (terre)', dates: '20 avril – 20 mai' },
  gemini:      { signe: 'Gémeaux',    luvila: 'Zeba',      animal: 'Zèbre',       element: 'Mpi (air)',   dates: '21 mai – 20 juin' },
  cancer:      { signe: 'Cancer',     luvila: 'Nguvu',     animal: 'Hippopotame', element: 'Masa (eau)',  dates: '21 juin – 22 juillet' },
  leo:         { signe: 'Lion',       luvila: 'Nkosi',     animal: 'Lion',        element: 'Tiya (feu)',  dates: '23 juillet – 22 août' },
  virgo:       { signe: 'Vierge',     luvila: 'Mfuluputu', animal: 'Dromadaire',  element: 'Nto (terre)', dates: '23 août – 22 septembre' },
  libra:       { signe: 'Balance',    luvila: 'Kwango',    animal: 'Girafe',      element: 'Mpi (air)',   dates: '23 septembre – 22 octobre' },
  scorpio:     { signe: 'Scorpion',   luvila: 'Nzau',      animal: 'Éléphant',    element: 'Masa (eau)',  dates: '23 octobre – 21 novembre' },
  sagittarius: { signe: 'Sagittaire', luvila: 'Ngo-mvudi', animal: 'Guépard',     element: 'Tiya (feu)',  dates: '22 novembre – 21 décembre' },
  capricorn:   { signe: 'Capricorne', luvila: 'Mbambi',    animal: 'Rhinocéros',  element: 'Nto (terre)', dates: '22 décembre – 19 janvier' },
  aquarius:    { signe: 'Verseau',    luvila: 'Kimpiti',   animal: 'Antilope',    element: 'Mpi (air)',   dates: '20 janvier – 18 février' },
  pisces:      { signe: 'Poissons',   luvila: 'Ngandu',    animal: 'Crocodile',   element: 'Masa (eau)',  dates: '19 février – 20 mars' },
}
export const MVILA_KEYS = Object.keys(MVILA)

/** Modalité et polarité Ki-Tuni (« 02 - Introduction aux 12 Mvila Kongo » p.6, p.8-9) */
export const MVILA_KI: Record<string, { modalite: string; polarite: string }> = {
  aries: { modalite: 'dia Ntente', polarite: 'dia Bakala' }, taurus: { modalite: 'dia Zole', polarite: 'dia Nkento' },
  gemini: { modalite: 'dia Tatu', polarite: 'dia Bakala' }, cancer: { modalite: 'dia Ntente', polarite: 'dia Nkento' },
  leo: { modalite: 'dia Zole', polarite: 'dia Bakala' }, virgo: { modalite: 'dia Tatu', polarite: 'dia Nkento' },
  libra: { modalite: 'dia Ntente', polarite: 'dia Bakala' }, scorpio: { modalite: 'dia Zole', polarite: 'dia Nkento' },
  sagittarius: { modalite: 'dia Tatu', polarite: 'dia Bakala' }, capricorn: { modalite: 'dia Ntente', polarite: 'dia Nkento' },
  aquarius: { modalite: 'dia Zole', polarite: 'dia Bakala' }, pisces: { modalite: 'dia Tatu', polarite: 'dia Nkento' },
}

/** Repères de l'astrologie occidentale (tradition générale, pas un enseignement Ki-Tuni) */
export const SIGNE_OCCIDENTAL: Record<string, { maitre: string; qualites: string; defi: string }> = {
  aries:       { maitre: 'Mars',             qualites: 'élan, courage, spontanéité, goût de l’initiative', defi: 'l’impatience et l’impulsivité' },
  taurus:      { maitre: 'Vénus',            qualites: 'stabilité, sensualité, patience, sens du concret', defi: 'l’entêtement et la peur du changement' },
  gemini:      { maitre: 'Mercure',          qualites: 'curiosité, vivacité d’esprit, sens de l’échange', defi: 'la dispersion' },
  cancer:      { maitre: 'la Lune',          qualites: 'sensibilité, mémoire, sens du foyer et de la protection', defi: 'la susceptibilité et le repli' },
  leo:         { maitre: 'le Soleil',        qualites: 'générosité, rayonnement, créativité, cœur', defi: 'l’orgueil et le besoin d’être vu' },
  virgo:       { maitre: 'Mercure',          qualites: 'précision, discernement, sens du service', defi: 'l’inquiétude et l’excès de critique' },
  libra:       { maitre: 'Vénus',            qualites: 'harmonie, diplomatie, sens de la justice et de la relation', defi: 'l’indécision' },
  scorpio:     { maitre: 'Pluton (et Mars)', qualites: 'intensité, profondeur, pouvoir de transformation', defi: 'la possessivité et le contrôle' },
  sagittarius: { maitre: 'Jupiter',          qualites: 'enthousiasme, quête de sens, goût du voyage et de la liberté', defi: 'l’excès et la dispersion' },
  capricorn:   { maitre: 'Saturne',          qualites: 'persévérance, responsabilité, ambition patiente', defi: 'la rigidité et la dureté envers soi' },
  aquarius:    { maitre: 'Uranus (et Saturne)', qualites: 'originalité, fraternité, esprit libre et visionnaire', defi: 'le détachement' },
  pisces:      { maitre: 'Neptune (et Jupiter)', qualites: 'compassion, intuition, imagination, sens du sacré', defi: 'la confusion et la fuite' },
}

export const MPINANZA: Record<string, string> = {
  sun: 'Ntangu', moon: 'Ngonda', mercury: 'Hangia', venus: 'Kazayu', mars: 'Kavita',
  jupiter: 'Kizaka', saturn: 'Kimbenza', uranus: 'Lukazi', neptune: 'Nepitu', pluto: 'Nengilu',
  north_node: 'Sukula', south_node: 'Mfuka',
}

/**
 * Lexique des Mpinanza (astres) : nom en kikongo et équivalent en français.
 * Sources : « 04 - Les Mpina-Nza » p.9 (Ntangu à Lukazi, Nto) ; cours 11 p.2 (Nepitu, Nengilu ;
 * Lukazi, Nepitu et Nengilu = Ba-Mpinanza transpersonnelles) ; cours 13 p.3-4 (Zita-Ngonda : Sukula, Mfuka).
 */
export const LEXIQUE_MPINANZA: { id: string; kikongo: string; francais: string; symbole: string; transpersonnelle?: boolean }[] = [
  { id: 'sun', kikongo: 'Ntangu', francais: 'le Soleil', symbole: '☉' },
  { id: 'moon', kikongo: 'Ngonda', francais: 'la Lune', symbole: '☽' },
  { id: 'mercury', kikongo: 'Hangia', francais: 'Mercure', symbole: '☿' },
  { id: 'venus', kikongo: 'Kazayu', francais: 'Vénus', symbole: '♀' },
  { id: 'mars', kikongo: 'Kavita', francais: 'Mars', symbole: '♂' },
  { id: 'jupiter', kikongo: 'Kizaka', francais: 'Jupiter', symbole: '♃' },
  { id: 'saturn', kikongo: 'Kimbenza', francais: 'Saturne', symbole: '♄' },
  { id: 'uranus', kikongo: 'Lukazi', francais: 'Uranus', symbole: '♅', transpersonnelle: true },
  { id: 'neptune', kikongo: 'Nepitu', francais: 'Neptune', symbole: '♆', transpersonnelle: true },
  { id: 'pluto', kikongo: 'Nengilu', francais: 'Pluton', symbole: '♇', transpersonnelle: true },
  { id: 'earth', kikongo: 'Nto', francais: 'la Terre', symbole: '♁' },
]

/** Zita-Ngonda : les nœuds de la Lune (cours 13 p.3-4) */
export const LEXIQUE_NOEUDS: { id: string; kikongo: string; francais: string; symbole: string; sens: string }[] = [
  { id: 'north_node', kikongo: 'Sukula', francais: 'le Nœud Nord', symbole: '☊', sens: 'Darma : là où l’on va' },
  { id: 'south_node', kikongo: 'Mfuka', francais: 'le Nœud Sud', symbole: '☋', sens: 'Karma : d’où l’on vient' },
]

export interface CielMessage { kind: 'natal' | 'mvila'; day: string; mvila: string | null; body: string; sources: Array<{ cours: string; page: number }> }
