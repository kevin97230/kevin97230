import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { callFunction, supabase } from '../../lib/supabase'
import { addDays, formatDateTime, formatDay, todayISO } from '../../lib/dates'
import { RETENTION_YEARS } from '../../config'
import { ACCESS_LABEL, STATUS_LABEL, type AccessType, type Profile } from '../../lib/types'
import { ErrorText, Page, Spinner } from '../../components/ui'

export default function GuideMembres() {
  const [members, setMembers] = useState<Profile[] | null>(null)
  const [lastPractice, setLastPractice] = useState<Record<string, string>>({})
  const [open, setOpen] = useState(false)
  const [toPurge, setToPurge] = useState<PurgeRow[]>([])

  const load = async () => {
    const { data } = await supabase.from('profiles').select('*').eq('role', 'member').order('created_at', { ascending: false })
    setMembers((data as Profile[]) ?? [])
    const { data: logs } = await supabase.from('practice_logs').select('user_id,day').gte('day', addDays(todayISO(), -60)).order('day', { ascending: false })
    const map: Record<string, string> = {}
    for (const l of logs ?? []) if (!map[l.user_id]) map[l.user_id] = l.day
    setLastPractice(map)
    const { data: purge } = await supabase.rpc('guide_members_to_purge')
    setToPurge((purge as PurgeRow[]) ?? [])
  }

  const purge = async (r: PurgeRow) => {
    if (!window.confirm(`Supprimer définitivement ${r.display_name || r.email} et toutes ses données (journal, vocaux, messages) ?`)) return
    try { await callFunction('purge-member', { member_id: r.member_id }); await load() }
    catch { window.alert('La suppression n’a pas abouti. Réessaie plus tard.') }
  }
  useEffect(() => { void load() }, [])

  if (!members) return <Spinner />
  const today = todayISO()

  return (
    <Page title="Membres">
      {open ? <InviteForm onDone={() => { setOpen(false); void load() }} onCancel={() => setOpen(false)} />
        : <button className="btn-primary w-full" onClick={() => setOpen(true)}>✉︎ Inviter un membre</button>}
      {toPurge.length > 0 && (
        <section className="card space-y-3 !bg-amber-50 dark:!bg-nuit-800">
          <h2 className="text-2xl">À supprimer (conservation de {RETENTION_YEARS} ans)</h2>
          <p className="text-sm opacity-80">Accès terminé et aucune connexion depuis plus de {RETENTION_YEARS} ans. La politique de confidentialité prévoit leur suppression.</p>
          {toPurge.map((r) => (
            <div key={r.member_id} className="flex items-center justify-between gap-3 text-sm">
              <span>{r.display_name || r.email}<span className="block text-xs opacity-60">dernière connexion : {r.last_sign_in_at ? formatDateTime(r.last_sign_in_at) : 'jamais'}</span></span>
              <button className="shrink-0 text-rose-700 underline" onClick={() => purge(r)}>Supprimer</button>
            </div>
          ))}
        </section>
      )}
      <ul className="space-y-2">
        {members.map((m) => {
          const expired = m.access_ends_at && m.access_ends_at < today
          return (
            <li key={m.id}>
              <Link to={`/guide/membres/${m.id}`} className="card block !p-4">
                <p className="font-poesie text-xl">{m.display_name || m.email}</p>
                <p className="text-xs opacity-70">{m.email}</p>
                <p className="mt-1 text-xs">
                  <span className={expired ? 'text-rose-700' : ''}>{expired ? 'Accès terminé' : STATUS_LABEL[m.status]}</span>
                  {' · '}{ACCESS_LABEL[m.access_type]}
                  {m.access_ends_at ? ` · jusqu’au ${formatDay(m.access_ends_at, { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}
                  {lastPractice[m.id] ? ` · dernière pratique ${formatDay(lastPractice[m.id], { day: 'numeric', month: 'short' })}` : ''}
                </p>
              </Link>
            </li>
          )
        })}
      </ul>
    </Page>
  )
}

interface PurgeRow { member_id: string; display_name: string; email: string; access_ends_at: string; last_sign_in_at: string | null }

function InviteForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [type, setType] = useState<AccessType>('cycle_3_mois')
  const [ends, setEnds] = useState(addDays(todayISO(), 91))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const changeType = (t: AccessType) => {
    setType(t)
    if (t === 'cycle_3_mois') setEnds(addDays(todayISO(), 91))
    if (t === 'abonnement') setEnds(addDays(todayISO(), 31))
    if (t === 'offert') setEnds('')
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      await callFunction('invite-member', {
        email: email.trim().toLowerCase(), display_name: name.trim(), access_type: type, access_ends_at: ends || null,
        redirect_to: window.location.origin,
      })
      onDone()
    } catch (err) {
      setError('L’invitation n’a pas pu partir. ' + (err instanceof Error ? err.message : ''))
    }
    setBusy(false)
  }

  return (
    <form onSubmit={submit} className="card space-y-3">
      <h2 className="text-2xl">Inviter un membre</h2>
      <label className="block"><span className="label">Email</span>
        <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="block"><span className="label">Prénom</span>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="block"><span className="label">Type d’accès</span>
        <select className="input" value={type} onChange={(e) => changeType(e.target.value as AccessType)}>
          {(Object.keys(ACCESS_LABEL) as AccessType[]).map((k) => <option key={k} value={k}>{ACCESS_LABEL[k]}</option>)}
        </select></label>
      <label className="block"><span className="label">Fin d’accès (vide = sans fin)</span>
        <input className="input" type="date" value={ends} onChange={(e) => setEnds(e.target.value)} /></label>
      <ErrorText>{error}</ErrorText>
      <div className="flex gap-2">
        <button type="button" className="btn-ghost flex-1" onClick={onCancel}>Annuler</button>
        <button className="btn-primary flex-1" disabled={busy}>{busy ? 'Envoi…' : 'Envoyer l’invitation'}</button>
      </div>
    </form>
  )
}
