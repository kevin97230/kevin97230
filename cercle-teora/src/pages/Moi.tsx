import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { callFunction, supabase } from '../lib/supabase'
import { getDeviceId, isIOS, isStandalone } from '../lib/device'
import { formatDateTime, formatDay } from '../lib/dates'
import { currentSubscription, disablePush, enablePush, pushSupported } from '../lib/push'
import { ACCESS_LABEL } from '../lib/types'
import { MedicalNotice, Page } from '../components/ui'

interface Device { id: string; device_id: string; label: string; last_seen_at: string }

export default function Moi() {
  const { t, profile, session, refreshProfile, signOut, isGuide } = useAuth()
  const nav = useNavigate()
  const [name, setName] = useState(profile?.display_name ?? '')
  const [saved, setSaved] = useState(false)
  const [devices, setDevices] = useState<Device[]>([])
  const [push, setPush] = useState(false)
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    supabase.from('device_sessions').select('id,device_id,label,last_seen_at').eq('user_id', session!.user.id)
      .order('last_seen_at', { ascending: false }).then(({ data }) => setDevices(data ?? []))
    currentSubscription().then((s) => setPush(Boolean(s)))
  }, [session])

  if (!profile || !session) return null

  const saveName = async () => {
    await supabase.from('profiles').update({ display_name: name.trim() }).eq('id', profile.id)
    await refreshProfile(); setSaved(true); setTimeout(() => setSaved(false), 2000)
  }
  const setAddress = async (tu: boolean) => {
    await supabase.from('profiles').update({ tutoiement: tu }).eq('id', profile.id)
    await refreshProfile()
  }
  const togglePush = async () => {
    setBusy('push')
    if (push) { await disablePush(); setPush(false) }
    else setPush(await enablePush(profile.id))
    setBusy('')
  }
  const exportData = async () => {
    setBusy('export'); setMsg('')
    try {
      const data = await callFunction('export-data')
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `mes-donnees-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(a.href)
    } catch { setMsg(t('common.error')) }
    setBusy('')
  }
  const deleteAccount = async () => {
    const answer = window.prompt(t('moi.delete_confirm'))
    if (answer?.trim().toUpperCase() !== 'SUPPRIMER') return
    setBusy('delete')
    try {
      await callFunction('delete-account')
      await signOut()
      nav('/connexion', { replace: true })
    } catch { setMsg(t('common.error')); setBusy('') }
  }

  const iosNeedsInstall = isIOS() && !isStandalone()

  return (
    <Page title={t('moi.title')}>
      <section className="card space-y-4">
        <label className="block">
          <span className="label">{t('moi.name')}</span>
          <div className="flex gap-2">
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
            <button className="btn-soft shrink-0" onClick={saveName} disabled={name.trim() === profile.display_name}>{saved ? '✓' : t('common.save')}</button>
          </div>
        </label>
        <div>
          <span className="label">{t('moi.address')}</span>
          <div className="flex gap-2">
            <button className={profile.tutoiement ? 'btn-primary flex-1' : 'btn-ghost flex-1'} onClick={() => setAddress(true)}>{t('moi.tu')}</button>
            <button className={!profile.tutoiement ? 'btn-primary flex-1' : 'btn-ghost flex-1'} onClick={() => setAddress(false)}>{t('moi.vous')}</button>
          </div>
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="text-2xl">{t('moi.notifications')}</h2>
        {iosNeedsInstall ? <p className="text-sm opacity-80">{t('moi.notif_ios')}</p>
          : pushSupported() ? (
            <label className="flex items-center justify-between gap-4 text-sm">
              <span>{t('moi.notif_on')}</span>
              <input type="checkbox" className="h-6 w-6 accent-eau-500" checked={push} disabled={busy === 'push'} onChange={togglePush} />
            </label>
          ) : <p className="text-sm opacity-70">Les notifications ne sont pas disponibles sur cet appareil.</p>}
      </section>

      {!isGuide && (
        <section className="card space-y-2">
          <h2 className="text-2xl">{t('moi.access')}</h2>
          <p className="text-sm">{ACCESS_LABEL[profile.access_type]}
            {profile.access_ends_at ? ` · jusqu’au ${formatDay(profile.access_ends_at, { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}</p>
        </section>
      )}

      <section className="card space-y-3">
        <h2 className="text-2xl">{t('moi.devices')}</h2>
        <ul className="space-y-2 text-sm">
          {devices.map((d) => (
            <li key={d.id} className="flex justify-between gap-2">
              <span>{d.label || 'Appareil'}{d.device_id === getDeviceId() && <em className="opacity-60"> — {t('moi.this_device')}</em>}</span>
              <span className="opacity-60">{formatDateTime(d.last_seen_at)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <Link to="/ciel" className="btn-ghost">☉ Mon ciel du jour</Link>
        <Link to="/journal" className="btn-ghost">{t('moi.journal')}</Link>
        <Link to="/methode" className="btn-ghost">{t('methode.title')}</Link>
        <Link to="/crise" className="btn-ghost">{t('moi.crisis')}</Link>
        <Link to="/confidentialite" className="btn-ghost">{t('moi.privacy')}</Link>
        <button className="btn-ghost" onClick={exportData} disabled={busy === 'export'}>⇩ {t('moi.export')}</button>
        <button className="btn-ghost" onClick={() => signOut()}>{t('moi.logout')}</button>
        {!isGuide && <button className="mt-4 text-sm text-rose-700 underline dark:text-rose-300" onClick={deleteAccount} disabled={busy === 'delete'}>{t('moi.delete')}</button>}
        {msg && <p className="text-sm text-rose-700">{msg}</p>}
      </section>

      <MedicalNotice />
    </Page>
  )
}
