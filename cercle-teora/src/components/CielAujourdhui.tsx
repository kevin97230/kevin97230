import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { todayISO } from '../lib/dates'
import { MPINANZA, MVILA } from '../lib/kituni'
import { phaseDuJour, PHASES } from '../lib/lune'
import { ChartWheel, type WheelChart, type WheelPoint } from './ChartWheel'

/** Le ciel du jour en roue (calculé pour la Martinique, à midi) */
export function CielAujourdhui() {
  const day = todayISO()
  const [sky, setSky] = useState<WheelChart | null>(null)
  const [ouvert, setOuvert] = useState(false)
  useEffect(() => {
    supabase.from('daily_sky').select('sky').eq('day', day).maybeSingle()
      .then(({ data }) => setSky((data?.sky as WheelChart) ?? null))
  }, [day])
  if (!sky) return null
  const lune = phaseDuJour(day)
  return (
    <section className="card">
      <p className="eyebrow mb-1">Le ciel d’aujourd’hui</p>
      <p className="mb-3 text-sm opacity-70">{PHASES[lune.id].symbole} {PHASES[lune.id].nom}{lune.heure ? ` à ${lune.heure}` : ''} · Martinique, à midi</p>
      <ChartWheel chart={sky} title="Roue du ciel d’aujourd’hui" />
      <button className="mt-3 text-sm underline opacity-70" onClick={() => setOuvert(!ouvert)}>{ouvert ? 'Masquer les positions' : 'Voir les positions'}</button>
      {ouvert && (
        <ul className="mt-2 text-sm">
          {(sky.bodies as Array<WheelPoint & { name_fr?: string }>).map((b) => (
            <li key={b.id} className="flex justify-between gap-3 border-b border-eau-50 py-1 last:border-0 dark:border-nuit-800">
              <span>{b.name_fr} <span className="opacity-60">· {MPINANZA[b.id]}</span></span>
              <span>{b.pos_in_sign_dm} {MVILA[b.sign ?? '']?.signe}{b.retrograde ? ' · R' : ''}</span>
            </li>
          ))}
        </ul>
      )}
      <Link to="/lexique" className="mt-3 block text-sm underline opacity-70">Lexique kikongo – français</Link>
    </section>
  )
}
