import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { MPINANZA, MVILA } from '../lib/kituni'
import { ChartWheel, type WheelChart } from './ChartWheel'

type Point = { id?: string; name_fr?: string; sign: string; pos_in_sign_dm: string; house?: number; retrograde?: boolean }
type Chart = { bodies?: Point[]; nodes?: Point[]; angles?: Record<string, Point> }

/** Thème natal du membre : positions avec leurs noms Ki-Tuni (Mpinanza, Mvila) */
export function MonTheme({ userId, heureConnue }: { userId: string; heureConnue: boolean }) {
  const [chart, setChart] = useState<Chart | null>(null)
  useEffect(() => {
    supabase.from('natal_charts').select('chart').eq('user_id', userId).maybeSingle()
      .then(({ data }) => setChart((data?.chart as Chart) ?? null))
  }, [userId])
  if (!chart?.bodies) return null

  const signe = (s: string) => `${MVILA[s]?.luvila ?? s} (${MVILA[s]?.signe ?? s})`
  const ligne = (p: Point, nom: string) => (
    <li key={nom} className="flex justify-between gap-3 border-b border-eau-50 py-1.5 last:border-0 dark:border-nuit-800">
      <span><strong className="font-poesie text-lg">{nom}</strong>{p.name_fr && <span className="opacity-60"> · {p.name_fr}</span>}</span>
      <span className="text-right">{p.pos_in_sign_dm} {signe(p.sign)}
        {heureConnue && p.house ? <span className="opacity-60"> · maison {p.house}</span> : null}
        {p.retrograde ? <span className="opacity-60"> · R</span> : null}</span>
    </li>
  )
  const asc = chart.angles?.asc, mc = chart.angles?.mc
  return (
    <section className="card">
      <p className="eyebrow mb-3">Mon thème natal</p>
      <ChartWheel chart={chart as unknown as WheelChart} showHouses={heureConnue} title="Roue de mon thème natal" />
      <ul className="mt-4 text-sm">
        {chart.bodies.map((b) => ligne(b, MPINANZA[b.id ?? ''] ?? b.name_fr ?? ''))}
        {(chart.nodes ?? []).map((n) => ligne(n, MPINANZA[n.id ?? ''] ?? n.name_fr ?? ''))}
        {heureConnue && asc && ligne({ ...asc, name_fr: 'Ascendant' }, 'Ascendant')}
        {heureConnue && mc && ligne({ ...mc, name_fr: 'Milieu du ciel' }, 'MC')}
      </ul>
      {!heureConnue && <p className="mt-3 text-xs opacity-60">Heure de naissance inconnue : ascendant et maisons non affichés.</p>}
      <p className="mt-3 text-xs opacity-60">Calculé avec les éphémérides KI-NTUNI. R = rétrograde.</p>
      <Link to="/lexique" className="mt-3 block text-sm underline opacity-70">Lexique kikongo – français</Link>
    </section>
  )
}
