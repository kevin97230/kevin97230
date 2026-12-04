import { MPINANZA, MVILA } from '../lib/kituni'

// Roue du thème : zodiaque, maisons, planètes et aspects, l'Ascendant à gauche (style des roues classiques).

export type WheelPoint = { id: string; longitude: number; retrograde?: boolean; pos_in_sign_dm?: string; sign?: string }
export type WheelChart = {
  bodies?: WheelPoint[]
  nodes?: WheelPoint[]
  houses?: Array<{ number: number; cusp: number }>
  angles?: Record<string, { longitude: number }>
  aspects?: Array<{ a: string; b: string; type: string }>
}

const SIGNES = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces']
const GLYPHE_SIGNE = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓']
// Feu, Terre, Air, Eau
const COULEUR_ELEMENT = ['#d9534f', '#5b8c3a', '#c9a227', '#3a78b5']
const GLYPHE: Record<string, string> = {
  sun: '☉', moon: '☽', mercury: '☿', venus: '♀', mars: '♂', jupiter: '♃', saturn: '♄',
  uranus: '♅', neptune: '♆', pluto: '♇', north_node: '☊', south_node: '☋',
}
const COULEUR_ASPECT: Record<string, { c: string; dash?: string }> = {
  opposition: { c: '#d9534f' }, square: { c: '#d9534f' },
  trine: { c: '#3a78b5' }, sextile: { c: '#3a78b5', dash: '4 3' },
  quincunx: { c: '#5b8c3a', dash: '2 3' },
}
const VS = '︎' // affichage texte (pas emoji)

export function ChartWheel({ chart, showHouses = true, size = 340, title }: {
  chart: WheelChart; showHouses?: boolean; size?: number; title?: string
}) {
  const C = 170, R0 = 156, R1 = 132, R2 = 124, R3 = 62
  const asc = showHouses && chart.angles?.asc ? chart.angles.asc.longitude : 0
  // Ascendant (ou 0° Bélier) à gauche, sens inverse des aiguilles d'une montre
  const xy = (lon: number, r: number) => {
    const a = (180 + lon - asc) * Math.PI / 180
    return [C + r * Math.cos(a), C - r * Math.sin(a)] as const
  }
  const arc = (l1: number, l2: number, ro: number, ri: number) => {
    const [x1, y1] = xy(l1, ro), [x2, y2] = xy(l2, ro), [x3, y3] = xy(l2, ri), [x4, y4] = xy(l1, ri)
    return `M${x1},${y1} A${ro},${ro} 0 0 0 ${x2},${y2} L${x3},${y3} A${ri},${ri} 0 0 1 ${x4},${y4} Z`
  }

  const points = [...(chart.bodies ?? []), ...(chart.nodes ?? []).filter((n) => n.id === 'north_node')]
  // Écarte les planètes trop proches pour que les symboles restent lisibles
  const placed = points.map((p) => ({ ...p, pos: p.longitude })).sort((a, b) => a.longitude - b.longitude)
  const MIN = 8
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 0; i < placed.length; i++) {
      const a = placed[i], b = placed[(i + 1) % placed.length]
      let d = b.pos - a.pos; if (d < 0) d += 360
      if (placed.length > 1 && d < MIN) { const shift = (MIN - d) / 2; a.pos -= shift; b.pos += shift }
    }
  }

  const angleLabels = showHouses && chart.angles ? [
    ['asc', 'AC'], ['mc', 'MC'],
  ].filter(([k]) => chart.angles?.[k]) : []

  return (
    <figure className="mx-auto" style={{ maxWidth: size }}>
      <svg viewBox="0 0 340 340" role="img" aria-label={title ?? 'Roue du thème'} className="h-auto w-full select-none">
        <circle cx={C} cy={C} r={R0} fill="none" stroke="currentColor" strokeOpacity=".35" />
        {/* Zodiaque */}
        {SIGNES.map((s, i) => {
          const col = COULEUR_ELEMENT[i % 4]
          const [gx, gy] = xy(i * 30 + 15, (R0 + R1) / 2)
          return (
            <g key={s}>
              <path d={arc(i * 30, i * 30 + 30, R0, R1)} fill={col} fillOpacity=".12" stroke="currentColor" strokeOpacity=".3" strokeWidth=".6" />
              <text x={gx} y={gy} textAnchor="middle" dominantBaseline="central" fontSize="16" fill={col}>
                <title>{`${MVILA[s]?.signe} · ${MVILA[s]?.luvila}`}</title>{GLYPHE_SIGNE[i] + VS}
              </text>
            </g>
          )
        })}
        {/* Graduations */}
        {Array.from({ length: 72 }, (_, i) => {
          const l = i * 5, long = i % 2 === 0
          const [x1, y1] = xy(l, R1), [x2, y2] = xy(l, R1 - (long ? 6 : 3))
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeOpacity=".35" strokeWidth=".6" />
        })}
        <circle cx={C} cy={C} r={R1} fill="none" stroke="currentColor" strokeOpacity=".35" />
        <circle cx={C} cy={C} r={R3} fill="none" stroke="currentColor" strokeOpacity=".3" />

        {/* Maisons */}
        {showHouses && chart.houses?.map((h, i) => {
          const angulaire = [1, 4, 7, 10].includes(h.number)
          const [x1, y1] = xy(h.cusp, R1), [x2, y2] = xy(h.cusp, R3)
          const next = chart.houses![(i + 1) % chart.houses!.length].cusp
          const mid = h.cusp + ((next - h.cusp + 360) % 360) / 2
          const [nx, ny] = xy(mid, R3 + 9)
          return (
            <g key={h.number}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeOpacity={angulaire ? '.8' : '.3'} strokeWidth={angulaire ? 1.4 : .7} />
              <text x={nx} y={ny} textAnchor="middle" dominantBaseline="central" fontSize="7.5" fill="currentColor" fillOpacity=".55">{h.number}</text>
            </g>
          )
        })}
        {angleLabels.map(([k, lab]) => {
          const [x, y] = xy(chart.angles![k].longitude, R0 + 9)
          return <g key={k}><text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="9" fontWeight="700" fill="currentColor">{lab}</text></g>
        })}

        {/* Aspects */}
        {chart.aspects?.map((a, i) => {
          const st = COULEUR_ASPECT[a.type]
          const pa = points.find((p) => p.id === a.a), pb = points.find((p) => p.id === a.b)
          if (!st || !pa || !pb) return null
          const [x1, y1] = xy(pa.longitude, R3), [x2, y2] = xy(pb.longitude, R3)
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={st.c} strokeWidth=".9" strokeOpacity=".75" strokeDasharray={st.dash} />
        })}

        {/* Planètes */}
        {placed.map((p) => {
          const [mx, my] = xy(p.longitude, R1 - 1)
          const [lx, ly] = xy(p.longitude, R1 - 7)
          const [gx, gy] = xy(p.pos, R2 - 13)
          const [dx, dy] = xy(p.pos, R2 - 32)
          const deg = Math.floor(((p.longitude % 30) + 30) % 30)
          return (
            <g key={p.id}>
              <circle cx={mx} cy={my} r="1.6" fill="currentColor" />
              <line x1={lx} y1={ly} x2={gx} y2={gy} stroke="currentColor" strokeOpacity=".25" strokeWidth=".5" />
              <text x={gx} y={gy} textAnchor="middle" dominantBaseline="central" fontSize="17" fill="currentColor">
                <title>{`${MPINANZA[p.id] ?? p.id}${p.pos_in_sign_dm ? ` · ${p.pos_in_sign_dm} ${MVILA[p.sign ?? '']?.signe ?? ''}` : ''}${p.retrograde ? ' · rétrograde' : ''}`}</title>
                {(GLYPHE[p.id] ?? '•') + VS}
              </text>
              <text x={dx} y={dy} textAnchor="middle" dominantBaseline="central" fontSize="8" fill="currentColor" fillOpacity=".75">{deg}°{p.retrograde ? 'ℛ' : ''}</text>
            </g>
          )
        })}
      </svg>
      <figcaption className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px] opacity-70">
        <span><span style={{ color: COULEUR_ASPECT.trine.c }}>━</span> harmonie (trigone, sextile)</span>
        <span><span style={{ color: COULEUR_ASPECT.square.c }}>━</span> tension (carré, opposition)</span>
        {showHouses && <span>AC Ascendant · MC Milieu du Ciel</span>}
      </figcaption>
    </figure>
  )
}

/** Correspondance des symboles, pour la légende sous la roue */
export const LEGENDE_PLANETES = Object.entries(GLYPHE).filter(([k]) => k !== 'south_node').map(([k, g]) => ({ id: k, glyphe: g + VS }))
