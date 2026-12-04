import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { callFunction, supabase } from '../../lib/supabase'
import { formatDateTime, formatDay } from '../../lib/dates'
import { ACCESS_LABEL, STATUS_LABEL, type AccessType, type MemberStatus, type Profile } from '../../lib/types'
import { PracticeCalendar, type PracticeDay } from '../../components/PracticeCalendar'
import { Page, Spinner } from '../../components/ui'
import { SeptJours } from '../../components/ParcoursCard'
import { JOURS_PAR_ETAPE, titreCourt, useParcours } from '../../lib/parcours'

interface Device { id: string; label: string; last_seen_at: string; created_at: string }
interface Listen { id: string; created_at: string; audio: { title: string } | null }

export default function GuideMembre() {
  const { id } = useParams()
  const [p, setP] = useState<Profile | null>(null)
  const [logs, setLogs] = useState<PracticeDay[]>([])
  const [devices, setDevices] = useState<Device[]>([])
  const [listens, setListens] = useState<Listen[]>([])
  const [saved, setSaved] = useState('')
  const parcours = useParcours(id)
  const [evenements, setEvenements] = useState<{ id: number; day: string; etape: number; kind: string }[]>([])
  useEffect(() => {
    supabase.from('parcours_evenements').select('id,day,etape,kind').eq('user_id', id!).order('id', { ascending: false }).limit(20)
      .then(({ data }) => setEvenements(data ?? []))
  }, [id, parcours.row])

  const load = async () => {
    const [a, b, c, d] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', id!).single(),
      supabase.from('practice_logs').select('day,moment').eq('user_id', id!),
      supabase.from('device_sessions').select('id,label,last_seen_at,created_at').eq('user_id', id!).order('last_seen_at', { ascending: false }),
      supabase.from('listen_events').select('id,created_at,audio:audio_assets(title)').eq('user_id', id!).order('created_at', { ascending: false }).limit(30),
    ])
    setP(a.data as Profile); setLogs((b.data as PracticeDay[]) ?? []); setDevices(c.data ?? []); setListens((d.data as unknown as Listen[]) ?? [])
  }
  useEffect(() => { void load() }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!p) return <Spinner />

  const save = async () => {
    const { error } = await supabase.from('profiles').update({
      display_name: p.display_name, status: p.status, access_type: p.access_type,
      access_ends_at: p.access_ends_at || null, guide_note: p.guide_note ?? null,
    }).eq('id', p.id)
    if (!error) {
      await supabase.from('access_periods').insert({ user_id: p.id, access_type: p.access_type, ends_on: p.access_ends_at || null, source: 'manuel' })
    }
    setSaved(error ? 'Erreur' : 'Enregistré ✓'); setTimeout(() => setSaved(''), 2500)
  }
  const revoke = async (deviceRow: string) => {
    if (!window.confirm('Déconnecter cet appareil ?')) return
    await supabase.rpc('guide_revoke_device', { p_device_row: deviceRow }); await load()
  }
  const resend = async () => {
    try {
      await callFunction('invite-member', { email: p.email, resend: true, redirect_to: window.location.origin })
      setSaved('Email renvoyé ✓')
    } catch { setSaved('Erreur d’envoi') }
    setTimeout(() => setSaved(''), 2500)
  }

  return (
    <Page back="/guide/membres" title={p.display_name || p.email} eyebrow={p.email}>
      <section className="card space-y-3">
        <h2 className="text-2xl">Accès</h2>
        <label className="block"><span className="label">Prénom</span>
          <input className="input" value={p.display_name} onChange={(e) => setP({ ...p, display_name: e.target.value })} /></label>
        <label className="block"><span className="label">Statut</span>
          <select className="input" value={p.status} onChange={(e) => setP({ ...p, status: e.target.value as MemberStatus })}>
            {(Object.keys(STATUS_LABEL) as MemberStatus[]).map((k) => <option key={k} value={k}>{STATUS_LABEL[k]}</option>)}
          </select></label>
        <label className="block"><span className="label">Type d’accès</span>
          <select className="input" value={p.access_type} onChange={(e) => setP({ ...p, access_type: e.target.value as AccessType })}>
            {(Object.keys(ACCESS_LABEL) as AccessType[]).map((k) => <option key={k} value={k}>{ACCESS_LABEL[k]}</option>)}
          </select></label>
        <label className="block"><span className="label">Fin d’accès (vide = sans fin)</span>
          <input className="input" type="date" value={p.access_ends_at ?? ''} onChange={(e) => setP({ ...p, access_ends_at: e.target.value || null })} /></label>
        <label className="block"><span className="label">Note privée (visible par toi seul)</span>
          <textarea className="input" rows={3} value={p.guide_note ?? ''} onChange={(e) => setP({ ...p, guide_note: e.target.value })} /></label>
        <p className="text-xs opacity-60">Consentement : {p.consent_at ? formatDateTime(p.consent_at) : 'pas encore donné'}</p>
        <div className="flex gap-2">
          <button className="btn-primary flex-1" onClick={save}>Enregistrer</button>
          {!p.consent_at && <button className="btn-ghost flex-1" onClick={resend}>Renvoyer l’invitation</button>}
        </div>
        {saved && <p className="text-sm">{saved}</p>}
      </section>

      <Link to={`/guide/ecoute/${p.id}`} className="btn-ghost w-full">◌ Ouvrir son fil d’écoute</Link>

      <section className="card space-y-3">
        <h2 className="text-2xl">Parcours de méditation</h2>
        {!parcours.row ? (
          <p className="text-sm opacity-70">Pas encore commencé.</p>
        ) : (
          <>
            <p className="text-sm">
              Commencé le {formatDay(parcours.row.commence_le)} · <strong>Étape {parcours.etat.etape}</strong>
              {parcours.etat.meditation ? ` · ${titreCourt(parcours.etat.meditation.title) || parcours.etat.meditation.title}` : ''}
            </p>
            {parcours.etat.phase === 'en_cours' ? (
              <>
                <SeptJours faits={parcours.etat.faits} faitAujourdhui={parcours.etat.faitAujourdhui} />
                <p className="text-sm opacity-80">
                  {parcours.etat.faits} jour{parcours.etat.faits > 1 ? 's' : ''} sur {JOURS_PAR_ETAPE} · aujourd’hui : {parcours.etat.faitAujourdhui ? 'fait ✓' : 'pas encore fait'}
                </p>
                {parcours.etat.manques.length > 0 && (
                  <p className="text-sm text-or-800 dark:text-or-300">
                    Jour{parcours.etat.manques.length > 1 ? 's' : ''} manqué{parcours.etat.manques.length > 1 ? 's' : ''} dans cette étape : {parcours.etat.manques.map((d) => formatDay(d, { day: 'numeric', month: 'short' })).join(', ')}
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm opacity-80">
                {parcours.etat.phase === 'attente' ? `Étape ${parcours.etat.etape - 1} terminée, l’étape ${parcours.etat.etape} s’ouvre demain.`
                  : parcours.etat.phase === 'prete' ? `Étape ${parcours.etat.etape - 1} terminée, l’étape ${parcours.etat.etape} est ouverte mais pas encore commencée.`
                  : `Étape ${parcours.etat.etape - 1} terminée. L’étape ${parcours.etat.etape} n’est pas encore publiée.`}
              </p>
            )}
            {evenements.length > 0 && (
              <ul className="space-y-0.5 text-xs opacity-70">
                {evenements.map((ev) => (
                  <li key={ev.id}>{formatDay(ev.day, { day: 'numeric', month: 'short' })} · Étape {ev.etape} {({ commence: 'commencée', terminee: 'terminée', recommencee: 'recommencée au jour 1 (jour manqué)', poursuivie: 'poursuivie malgré un jour manqué' } as Record<string, string>)[ev.kind] ?? ev.kind}</li>
                ))}
              </ul>
            )}
            <button className="btn-ghost w-full !text-sm" onClick={async () => {
              if (!window.confirm('Remettre à zéro tout le parcours de ce membre ? Il recommencera à l’étape 1.')) return
              await supabase.rpc('parcours_reinitialiser', { p_user: p.id }); await parcours.reload()
            }}>Remettre le parcours à zéro</button>
          </>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-2xl">Pratique</h2>
        <PracticeCalendar logs={logs} meditations={parcours.jours.map((j) => j.day)} manques={parcours.etat.manques} />
      </section>

      <section className="card space-y-2">
        <h2 className="text-2xl">Appareils ({devices.length}/2)</h2>
        {devices.length === 0 && <p className="text-sm opacity-60">Aucun appareil connecté.</p>}
        {devices.map((d) => (
          <div key={d.id} className="flex items-center justify-between gap-2 text-sm">
            <span>{d.label || 'Appareil'} <span className="opacity-60">· vu {formatDateTime(d.last_seen_at)}</span></span>
            <button className="text-xs text-rose-700 underline" onClick={() => revoke(d.id)}>déconnecter</button>
          </div>
        ))}
      </section>

      <section className="card space-y-2">
        <h2 className="text-2xl">Écoutes récentes</h2>
        {listens.length === 0 && <p className="text-sm opacity-60">Aucune écoute enregistrée.</p>}
        <ul className="space-y-1 text-sm">
          {listens.map((l) => <li key={l.id} className="flex justify-between gap-2"><span>{l.audio?.title ?? '—'}</span><span className="opacity-60">{formatDateTime(l.created_at)}</span></li>)}
        </ul>
      </section>
    </Page>
  )
}
