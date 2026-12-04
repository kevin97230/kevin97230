import { Logo } from '../components/Logo'
import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthProvider'
import { APP_NAME, CENTRE_NAME } from '../config'
import { ErrorText } from '../components/ui'

export default function Login() {
  const { session, t, wasEvicted, clearEvicted } = useAuth()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (session) return <Navigate to="/" replace />

  const sendCode = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true); setError('')
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { shouldCreateUser: false, emailRedirectTo: window.location.origin },
    })
    setBusy(false)
    if (error) {
      setError(/signups not allowed|not found|Signups/i.test(error.message) ? t('login.unknown') : t('common.error'))
      return
    }
    clearEvicted()
    setStep('code')
  }

  const verify = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true); setError('')
    const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: 'email' })
    setBusy(false)
    if (error) setError(t('login.bad_code'))
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-12">
      <Logo className="mb-5 h-20 w-auto self-start" />
      <p className="eyebrow mb-2">{CENTRE_NAME}</p>
      <h1 className="mb-2 text-5xl text-eau-800 dark:text-eau-100">{APP_NAME}</h1>
      <p className="mb-10 font-poesie text-xl italic text-eau-700/80 dark:text-eau-200/70">Le matin j’ouvre, le soir je ferme.</p>

      {wasEvicted && <p className="card mb-6 text-sm">{t('device.evicted')}</p>}

      {step === 'email' ? (
        <form onSubmit={sendCode} className="space-y-4">
          <p className="text-[15px] leading-relaxed">{t('login.intro')}</p>
          <label className="block">
            <span className="label">{t('login.email')}</span>
            <input className="input" type="email" required autoComplete="email" inputMode="email"
              value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <ErrorText>{error}</ErrorText>
          <button className="btn-primary w-full" disabled={busy}>{busy ? t('common.loading') : t('login.send')}</button>
          <p className="pt-4 text-xs leading-relaxed opacity-70">{t('login.invite_only')}</p>
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-4">
          <p className="text-[15px] leading-relaxed">{t('login.sent')}</p>
          <label className="block">
            <span className="label">{t('login.code')}</span>
            <input className="input text-center text-2xl tracking-[.5em]" inputMode="numeric" autoComplete="one-time-code"
              pattern="[0-9]{6,10}" maxLength={10} required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
          </label>
          <ErrorText>{error}</ErrorText>
          <button className="btn-primary w-full" disabled={busy}>{busy ? t('common.loading') : t('login.verify')}</button>
          <button type="button" className="w-full text-sm underline opacity-70" onClick={() => { setStep('email'); setCode('') }}>{t('login.other')}</button>
        </form>
      )}

      <div className="mt-12 flex justify-center gap-6 text-xs opacity-70">
        <Link to="/crise" className="underline">{t('crise.title')}</Link>
        <Link to="/confidentialite" className="underline">Confidentialité</Link>
      </div>
    </main>
  )
}
