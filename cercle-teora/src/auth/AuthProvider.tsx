import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { getDeviceId, getDeviceLabel } from '../lib/device'
import { todayISO } from '../lib/dates'
import { translate, type StringKey } from '../i18n/fr'
import type { Profile } from '../lib/types'

const EVICTED_FLAG = 'teora.evicted'

interface AuthState {
  session: Session | null
  profile: Profile | null
  loading: boolean
  /** Le profil n'a pas pu être chargé (réseau ou droits de la base) */
  profileError: boolean
  isGuide: boolean
  /** Accès aux contenus ouvert (actif, consentant, non expiré) */
  hasAccess: boolean
  tu: boolean
  t: (key: StringKey) => string
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
  /** Le compte a été ouvert sur un 3e appareil : cette session a été fermée */
  wasEvicted: boolean
  clearEvicted: () => void
}

const Ctx = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [profileError, setProfileError] = useState(false)
  const [wasEvicted, setWasEvicted] = useState(() => {
    try { return sessionStorage.getItem(EVICTED_FLAG) === '1' } catch { return false }
  })
  const registeredFor = useRef<string | null>(null)

  const loadProfile = useCallback(async (uid: string) => {
    const { data, error } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle()
    if (error) console.error('Profil illisible :', error.message)
    setProfileError(Boolean(error) || !data)
    setProfile((data as Profile) ?? null)
  }, [])

  const evict = useCallback(async () => {
    try { sessionStorage.setItem(EVICTED_FLAG, '1') } catch { /* rien */ }
    setWasEvicted(true)
    await supabase.auth.signOut({ scope: 'local' })
  }, [])

  // Session Supabase
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (!data.session) setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      if (!s) { setProfile(null); registeredFor.current = null; setLoading(false) }
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  // Profil + enregistrement de l'appareil (une fois par session)
  useEffect(() => {
    if (!session) return
    const uid = session.user.id
    let cancelled = false
    ;(async () => {
      if (registeredFor.current !== uid) {
        registeredFor.current = uid
        await supabase.rpc('register_device', { p_device_id: getDeviceId(), p_label: getDeviceLabel() })
      }
      await loadProfile(uid)
      if (!cancelled) setLoading(false)
    })()
    return () => { cancelled = true }
  }, [session, loadProfile])

  // Battement de cœur : cet appareil est-il toujours l'un des deux autorisés ?
  useEffect(() => {
    if (!session) return
    const check = async () => {
      if (document.visibilityState !== 'visible') return
      const { data, error } = await supabase.rpc('touch_device', { p_device_id: getDeviceId() })
      if (!error && data === false) await evict()
    }
    const interval = window.setInterval(check, 5 * 60 * 1000)
    document.addEventListener('visibilitychange', check)
    return () => { window.clearInterval(interval); document.removeEventListener('visibilitychange', check) }
  }, [session, evict])

  // Présence : un signal par minute tant que l'appli est ouverte et visible
  useEffect(() => {
    if (!session) return
    // .then() est indispensable : sans lui, supabase-js n'envoie jamais la requête
    const ping = () => { if (document.visibilityState === 'visible') supabase.rpc('presence_ping').then(() => {}, () => {}) }
    ping()
    const interval = window.setInterval(ping, 60 * 1000)
    document.addEventListener('visibilitychange', ping)
    return () => { window.clearInterval(interval); document.removeEventListener('visibilitychange', ping) }
  }, [session])

  const value = useMemo<AuthState>(() => {
    const tu = profile?.tutoiement ?? true
    const isGuide = profile?.role === 'guide'
    const hasAccess = isGuide || Boolean(
      profile && profile.status === 'active' && profile.consent_at &&
      (!profile.access_ends_at || profile.access_ends_at >= todayISO()),
    )
    return {
      session, profile, loading, profileError, isGuide, hasAccess, tu,
      t: (key) => translate(key, tu),
      refreshProfile: async () => { if (session) await loadProfile(session.user.id) },
      signOut: async () => { await supabase.auth.signOut({ scope: 'local' }) },
      wasEvicted,
      clearEvicted: () => { try { sessionStorage.removeItem(EVICTED_FLAG) } catch { /* rien */ } setWasEvicted(false) },
    }
  }, [session, profile, loading, profileError, wasEvicted, loadProfile])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth(): AuthState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth hors AuthProvider')
  return v
}
