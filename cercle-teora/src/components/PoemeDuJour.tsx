import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { todayISO } from '../lib/dates'

/** Poème d'auteur choisi d'après le ciel du jour (matin ou soir) */
export function PoemeDuJour({ moment }: { moment: 'matin' | 'soir' }) {
  const [p, setP] = useState<{ title: string; body: string } | null>(null)
  useEffect(() => {
    supabase.from('contents').select('title, body').eq('generated_day', todayISO()).eq('generated_slot', moment)
      .eq('published', true).maybeSingle().then(({ data }) => setP(data ?? null))
  }, [moment])
  if (!p) return null
  const [poeme, ...reste] = p.body.split(/\n\n(?=— )/)
  const [credit, ...lien] = reste.join('\n\n').split('\n\n')
  return (
    <section className="card">
      <p className="eyebrow mb-3">{moment === 'matin' ? 'Le poème du réveil' : 'Le poème pour entrer dans la nuit'}</p>
      <h2 className="mb-4 text-2xl">{p.title.split(' · ')[0]}</h2>
      <p className="poem mb-3">{poeme}</p>
      {credit && <p className="text-sm italic opacity-70">{credit}</p>}
      {lien.length > 0 && <p className="mt-3 text-sm opacity-80">✦ {lien.join(' ')}</p>}
    </section>
  )
}
