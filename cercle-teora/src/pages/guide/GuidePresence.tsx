import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { addDays, formatDateTime, todayISO } from '../../lib/dates'
import { Page, Spinner } from '../../components/ui'

type Membre = { id: string; display_name: string; email: string }
type Activite = { user_id: string; day: string; seconds: number; last_ping: string }
type Ligne = Membre & { enLigne: boolean; dernier: string | null; jour: number; semaine: number; mois: number }

const EN_LIGNE_MS = 2.5 * 60 * 1000

export function duree(s: number): string {
  if (s < 60) return s > 0 ? '< 1 min' : '—'
  const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60)
  return h ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`
}

/** Qui est en ligne, et temps passé dans l'appli par membre */
export default function GuidePresence() {
  const [lignes, setLignes] = useState<Ligne[] | null>(null)

  const load = useCallback(async () => {
    const today = todayISO()
    const [m, a] = await Promise.all([
      supabase.from('profiles').select('id,display_name,email').eq('role', 'member'),
      supabase.from('member_activity').select('user_id,day,seconds,last_ping').gte('day', addDays(today, -29)),
    ])
    const acts = (a.data as Activite[]) ?? []
    const now = Date.now()
    const res = ((m.data as Membre[]) ?? []).map((mb) => {
      const mine = acts.filter((x) => x.user_id === mb.id)
      const dernier = mine.reduce<string | null>((d, x) => (!d || x.last_ping > d ? x.last_ping : d), null)
      const somme = (depuis: string) => mine.filter((x) => x.day >= depuis).reduce((t, x) => t + x.seconds, 0)
      return {
        ...mb, dernier,
        enLigne: Boolean(dernier && now - Date.parse(dernier) < EN_LIGNE_MS),
        jour: somme(today), semaine: somme(addDays(today, -6)), mois: somme(addDays(today, -29)),
      }
    })
    res.sort((x, y) => Number(y.enLigne) - Number(x.enLigne) || (y.dernier ?? '').localeCompare(x.dernier ?? ''))
    setLignes(res)
  }, [])

  useEffect(() => {
    void load()
    const id = window.setInterval(load, 30_000)
    return () => window.clearInterval(id)
  }, [load])

  if (!lignes) return <Spinner />
  const enLigne = lignes.filter((l) => l.enLigne)

  return (
    <Page back="/guide" title="Présence" eyebrow="Connexions des membres">
      <section className="card">
        <p className="eyebrow mb-3">En ligne maintenant · {enLigne.length}</p>
        {enLigne.length === 0
          ? <p className="text-sm opacity-70">Personne n’est connecté en ce moment.</p>
          : <ul className="space-y-2">{enLigne.map((l) => (
              <li key={l.id} className="flex items-center gap-2 text-sm">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden />
                <Link to={`/guide/membres/${l.id}`} className="font-medium">{l.display_name || l.email}</Link>
                <span className="ml-auto opacity-60">{duree(l.jour)} aujourd’hui</span>
              </li>))}
            </ul>}
      </section>

      <section className="card overflow-x-auto">
        <p className="eyebrow mb-3">Temps passé dans l’appli</p>
        <table className="w-full text-sm">
          <thead className="text-left text-xs opacity-60">
            <tr><th className="pb-2 font-normal">Membre</th><th className="pb-2 font-normal">Aujourd’hui</th><th className="pb-2 font-normal">7 jours</th><th className="pb-2 font-normal">30 jours</th></tr>
          </thead>
          <tbody>
            {lignes.map((l) => (
              <tr key={l.id} className="border-t border-eau-100 dark:border-nuit-800">
                <td className="py-2 pr-2">
                  <span className="flex items-center gap-1.5">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${l.enLigne ? 'bg-emerald-500' : 'bg-eau-200 dark:bg-nuit-800'}`} aria-hidden />
                    <Link to={`/guide/membres/${l.id}`}>{l.display_name || l.email}</Link>
                  </span>
                  <span className="block text-[11px] opacity-50">{l.enLigne ? 'en ligne' : l.dernier ? `vu ${formatDateTime(l.dernier)}` : 'pas encore vu'}</span>
                </td>
                <td className="py-2 pr-2 lining-nums">{duree(l.jour)}</td>
                <td className="py-2 pr-2 lining-nums">{duree(l.semaine)}</td>
                <td className="py-2 lining-nums">{duree(l.mois)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-[11px] opacity-50">Temps compté quand l’appli est ouverte à l’écran. Mise à jour toutes les 30 secondes.</p>
      </section>
    </Page>
  )
}
