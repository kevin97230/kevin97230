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

export const MPINANZA: Record<string, string> = {
  sun: 'Ntangu', moon: 'Ngonda', mercury: 'Hangia', venus: 'Kazayu', mars: 'Kavita',
  jupiter: 'Kizaka', saturn: 'Kimbenza', uranus: 'Lukazi', neptune: 'Nepitu', pluto: 'Nengilu',
  north_node: 'Sukula', south_node: 'Mfuka',
}

export interface CielMessage { kind: 'natal' | 'mvila'; day: string; mvila: string | null; body: string; sources: Array<{ cours: string; page: number }> }
