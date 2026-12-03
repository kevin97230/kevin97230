import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { MVILA, type CielMessage } from '../lib/kituni'

/** Le message du ciel du jour du membre (personnel ou celui de son Mvila) */
export function useCielDuJour() {
  const { profile } = useAuth()
  const [msg, setMsg] = useState<CielMessage | null | undefined>(undefined)
  useEffect(() => {
    if (!profile || profile.ciel_mode === 'aucun' || !profile.ciel_mode) { setMsg(null); return }
    supabase.rpc('mon_ciel_du_jour').then(({ data }) => setMsg(((data as CielMessage[]) ?? [])[0] ?? null))
  }, [profile])
  return msg
}

export function CielCard({ withLink = true }: { withLink?: boolean }) {
  const { profile, tu } = useAuth()
  const msg = useCielDuJour()
  if (msg === undefined) return null

  if (!profile?.ciel_mode || profile.ciel_mode === 'aucun') {
    if (!withLink) return null
    return (
      <section className="card">
        <p className="eyebrow mb-2">Le ciel du jour</p>
        <p className="mb-4 text-sm opacity-80">
          {tu ? 'Chaque matin, un mot inspiré du Ki-Tuni et du ciel du jour, pour ton Mvila ou pour ton thème natal.'
              : 'Chaque matin, un mot inspiré du Ki-Tuni et du ciel du jour, pour votre Mvila ou votre thème natal.'}
        </p>
        <Link to="/ciel" className="btn-soft">{tu ? 'Choisir mon ciel' : 'Choisir mon ciel'}</Link>
      </section>
    )
  }

  const titre = msg?.kind === 'natal' ? 'Ton ciel personnel' : msg?.mvila ? `Ciel de ${MVILA[msg.mvila]?.luvila ?? ''}` : 'Le ciel du jour'
  return (
    <section className="card">
      <p className="eyebrow mb-3">{tu ? titre : titre.replace('Ton ', 'Votre ')}</p>
      {msg ? (
        <>
          <p className="poem mb-3 !text-xl">{msg.body}</p>
          {msg.sources.length > 0 && (
            <p className="text-xs opacity-60">D’après les cours Ki-Tuni : {msg.sources.map((s) => `${s.cours}, p. ${s.page}`).join(' · ')}</p>
          )}
        </>
      ) : (
        <p className="font-poesie text-lg italic opacity-70">TEORA prépare le ciel du jour. {tu ? 'Reviens un peu plus tard.' : 'Revenez un peu plus tard.'}</p>
      )}
      {withLink && <p className="mt-3"><Link to="/ciel" className="text-sm underline opacity-70">{tu ? 'Mon ciel : réglages' : 'Mon ciel : réglages'}</Link></p>}
    </section>
  )
}
