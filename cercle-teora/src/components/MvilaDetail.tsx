import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { todayISO } from '../lib/dates'
import { MVILA, MVILA_KI, SIGNE_OCCIDENTAL } from '../lib/kituni'

/** Fiche d'un Mvila : repères Ki-Tuni, repères occidentaux, message du jour */
export function MvilaDetail({ k, estLeMien, onChoisir, onFermer }: {
  k: string; estLeMien: boolean; onChoisir: () => Promise<void>; onFermer: () => void
}) {
  const { tu } = useAuth()
  const [msg, setMsg] = useState<string | null>(null)
  const m = MVILA[k], ki = MVILA_KI[k], occ = SIGNE_OCCIDENTAL[k]
  useEffect(() => {
    setMsg(null)
    supabase.from('horoscope_mvila').select('body').eq('day', todayISO()).eq('mvila', k).eq('status', 'publie').maybeSingle()
      .then(({ data }) => setMsg(data?.body ?? null))
  }, [k])
  return (
    <div className="mt-4 space-y-3 rounded-2xl border border-eau-100 p-4 dark:border-nuit-800">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-poesie text-3xl">{m.luvila}</p>
          <p className="text-sm opacity-70">{m.signe} · {m.dates}</p>
        </div>
        <button className="text-xl opacity-50" onClick={onFermer} aria-label="Fermer">×</button>
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
        <dt className="opacity-60">Animal</dt><dd>{m.animal}</dd>
        <dt className="opacity-60">Élément</dt><dd>{m.element}</dd>
        <dt className="opacity-60">Modalité</dt><dd>{ki.modalite}</dd>
        <dt className="opacity-60">Polarité</dt><dd>{ki.polarite}</dd>
      </dl>
      <div className="text-sm">
        <p className="eyebrow mb-1">En astrologie occidentale</p>
        <p>Signe gouverné par {occ.maitre}. Ses qualités : {occ.qualites}. Son défi : {occ.defi}.</p>
      </div>
      {msg && (
        <div className="text-sm">
          <p className="eyebrow mb-1">Le message du jour</p>
          <p className="font-poesie text-lg leading-snug">{msg}</p>
        </div>
      )}
      {estLeMien
        ? <p className="text-sm opacity-70">{tu ? 'C’est ton Mvila.' : 'C’est votre Mvila.'}</p>
        : <button className="btn-soft" onClick={() => void onChoisir()}>{tu ? 'C’est mon Mvila' : 'C’est mon Mvila'}</button>}
      <p className="text-[11px] opacity-50">Repères Ki-Tuni : « Introduction aux 12 Mvila Kongo » et « Les bases de l’analyse des Mvila ».</p>
    </div>
  )
}
