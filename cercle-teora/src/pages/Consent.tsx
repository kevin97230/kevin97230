import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthProvider'
import { CONSENT_VERSION } from '../config'
import { ErrorText, Spinner } from '../components/ui'

export default function Consent() {
  const { session, profile, loading, t, refreshProfile } = useAuth()
  const nav = useNavigate()
  const [name, setName] = useState('')
  const [data, setData] = useState(false)
  const [medical, setMedical] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { if (profile?.display_name) setName((n) => n || profile.display_name) }, [profile])

  if (loading) return <Spinner />
  if (!session) return <Navigate to="/connexion" replace />
  if (profile?.consent_at) return <Navigate to="/" replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true); setError('')
    if (name.trim()) await supabase.from('profiles').update({ display_name: name.trim() }).eq('id', session.user.id)
    const { error } = await supabase.rpc('give_consent', { p_version: CONSENT_VERSION })
    setBusy(false)
    if (error) { setError(t('common.error')); return }
    await refreshProfile()
    nav('/', { replace: true })
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-12">
      <h1 className="mb-4 text-4xl">{t('consent.title')}</h1>
      <p className="mb-8 leading-relaxed">{t('consent.intro')}</p>
      <form onSubmit={submit} className="space-y-6">
        <label className="block">
          <span className="label">{t('consent.name')}</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
        </label>
        <label className="flex gap-3 text-sm leading-relaxed">
          <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-eau-500" checked={data} onChange={(e) => setData(e.target.checked)} required />
          <span>{t('consent.data')} <Link to="/confidentialite" className="underline">Lire la politique</Link></span>
        </label>
        <label className="flex gap-3 text-sm leading-relaxed">
          <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-eau-500" checked={medical} onChange={(e) => setMedical(e.target.checked)} required />
          <span>{t('consent.medical')}</span>
        </label>
        <ErrorText>{error}</ErrorText>
        <button className="btn-primary w-full" disabled={!data || !medical || busy}>{t('consent.submit')}</button>
      </form>
    </main>
  )
}
