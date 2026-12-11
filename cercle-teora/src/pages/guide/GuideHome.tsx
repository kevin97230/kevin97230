import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { addDays, todayISO } from '../../lib/dates'
import { CRISIS } from '../../config'
import { Page } from '../../components/ui'

export default function GuideHome() {
  const [stats, setStats] = useState({ unread: 0, pending: 0, members: 0, programmed: 0, tonight: 0, aRelire: 0, enLigne: 0 })

  useEffect(() => {
    const today = todayISO()
    Promise.all([
      supabase.from('ecoute_messages').select('id', { count: 'exact', head: true }).eq('from_guide', false).is('read_at', null),
      supabase.from('posts').select('id', { count: 'exact', head: true }).eq('status', 'en_attente'),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'member'),
      supabase.from('daily_schedule').select('day', { count: 'exact', head: true }).gte('day', today).lte('day', addDays(today, 13)).not('morning_content_id', 'is', null),
      supabase.rpc('veillee_count'),
      supabase.from('horoscope_mvila').select('mvila', { count: 'exact', head: true }).gte('day', today).eq('status', 'brouillon'),
      supabase.from('contents').select('id', { count: 'exact', head: true }).gte('generated_day', today).eq('published', false),
      supabase.from('member_activity').select('user_id', { count: 'exact', head: true }).gte('last_ping', new Date(Date.now() - 150_000).toISOString()),
    ]).then(([u, p, m, s, v, hm, po, el]) => setStats({
      unread: u.count ?? 0, pending: p.count ?? 0, members: m.count ?? 0, programmed: s.count ?? 0, tonight: (v.data as number) ?? 0,
      aRelire: (hm.count ?? 0) + (po.count ?? 0), enLigne: el.count ?? 0,
    }))
  }, [])

  const tile = 'card flex flex-col gap-1 !p-4'
  return (
    <Page title="Espace TEORA">
      {!CRISIS.verified && (
        <p className="rounded-2xl bg-amber-100 p-3 text-sm text-amber-900">
          ⚠︎ Avant la mise en ligne : vérifier les numéros d’urgence (page « Si tu traverses une crise »).
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Link to="/guide/ecoute" className={tile}><span className="text-3xl font-poesie lining-nums">{stats.unread}</span><span className="text-sm opacity-70">message(s) à lire</span></Link>
        <Link to="/guide/cercle" className={tile}><span className="text-3xl font-poesie lining-nums">{stats.pending}</span><span className="text-sm opacity-70">témoignage(s) à modérer</span></Link>
        <Link to="/guide/programme" className={tile}><span className="text-3xl font-poesie lining-nums">{stats.programmed}/14</span><span className="text-sm opacity-70">jours programmés à venir</span></Link>
        {stats.aRelire > 0 && <Link to="/guide/ciel" className={`${tile} col-span-2 ring-2 ring-or-500/60`}><span className="text-3xl font-poesie lining-nums">{stats.aRelire}</span><span className="text-sm opacity-70">message(s) et poème(s) du ciel à relire et publier</span></Link>}
        <Link to="/guide/presence" className={tile}><span className="flex items-center gap-2 text-3xl font-poesie lining-nums"><span className={`h-2.5 w-2.5 rounded-full ${stats.enLigne ? 'bg-emerald-500' : 'bg-eau-200'}`} />{stats.enLigne}</span><span className="text-sm opacity-70">en ligne · temps de connexion</span></Link>
        <Link to="/guide/membres" className={tile}><span className="text-3xl font-poesie lining-nums">{stats.members}</span><span className="text-sm opacity-70">membre(s)</span></Link>
      </div>
      <p className="text-center font-poesie text-lg italic opacity-70">✦ {stats.tonight} membre(s) ont fermé leur journée ce soir</p>
      <div className="flex flex-col gap-3">
        <Link to="/guide/contenus/nouveau" className="btn-primary">＋ Écrire une poésie / déposer un audio</Link>
        <Link to="/guide/membres" className="btn-ghost">✉︎ Inviter un membre</Link>
        <Link to="/guide/cercle" className="btn-ghost">✍︎ Publier dans le cercle</Link>
        <Link to="/guide/ciel" className="btn-ghost">☾ Ciel du jour (horoscope)</Link>
        <Link to="/guide/accompagnant" className="btn-ghost">✎ Accompagnant des phrases (semaine 2)</Link>
        <Link to="/guide/cours" className="btn-ghost">☉ Chercher dans les cours Ki-Tuni</Link>
        <Link to="/lexique" className="btn-ghost">♁ Lexique du ciel (kikongo – français)</Link>
      </div>
    </Page>
  )
}
