import { Logo } from './Logo'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { APP_NAME } from '../config'

const memberTabs = [
  { to: '/', key: 'nav.accueil', icon: '⌂' },
  { to: '/meditation', key: 'nav.meditation', icon: '❂' },
  { to: '/matin', key: 'nav.matin', icon: '☀︎' },
  { to: '/soir', key: 'nav.soir', icon: '☾' },
  { to: '/ciel', key: 'nav.ciel', icon: '✦' },
  { to: '/ecoute', key: 'nav.ecoute', icon: '◌' },
] as const

const guideTabs = [
  { to: '/guide', label: 'Accueil', icon: '⌂' },
  { to: '/guide/programme', label: 'Programme', icon: '▦' },
  { to: '/guide/contenus', label: 'Contenus', icon: '❦' },
  { to: '/guide/ecoute', label: 'Écoute', icon: '◌' },
  { to: '/guide/membres', label: 'Membres', icon: '☺' },
] as const

export function Layout({ guide }: { guide?: boolean }) {
  const { t, isGuide, hasAccess, session } = useAuth()
  const { pathname } = useLocation()
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    if (!session || !hasAccess) return
    const q = isGuide
      ? supabase.from('ecoute_messages').select('id', { count: 'exact', head: true }).eq('from_guide', false).is('read_at', null)
      : supabase.from('ecoute_messages').select('id', { count: 'exact', head: true }).eq('from_guide', true).is('read_at', null)
    q.then(({ count }) => setUnread(count ?? 0))
  }, [pathname, session, isGuide, hasAccess])

  const tabCls = ({ isActive }: { isActive: boolean }) =>
    `relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] transition before:absolute before:top-0 before:h-0.5 before:w-8 before:rounded-full ${isActive ? 'font-medium text-eau-800 before:bg-or-500 dark:text-or-300' : 'text-eau-900/45 before:bg-transparent dark:text-eau-50/40'}`

  return (
    <div className="min-h-dvh">
      <header className="pt-safe sticky top-0 z-20 bg-[#f7f4ec]/85 backdrop-blur dark:bg-nuit-950/85">
        <div className="mx-auto flex max-w-xl items-center justify-between px-5 py-3">
          <Link to={guide ? '/guide' : '/'} className="flex items-center gap-2 font-poesie text-xl tracking-wide text-eau-800 dark:text-eau-100">
            <Logo className="h-6 w-auto" />{APP_NAME}{guide && <span className="ml-2 text-sm text-eau-600">· administration</span>}
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            {isGuide && (
              <Link to={guide ? '/' : '/guide'} className="btn-soft !px-3 !py-1.5">
                {guide ? 'Vue membre' : t('nav.guide')}
              </Link>
            )}
            <NavLink to="/moi" className="flex items-center gap-1 rounded-full border border-or-500/40 px-3 py-1.5 text-xs text-eau-800 dark:text-or-200" aria-label={t('nav.moi')}>◍ {t('nav.moi')}</NavLink>
          </nav>
        </div>
      </header>

      <Outlet />

      {(hasAccess || guide) && (
        <nav className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-eau-100 bg-[#f7f4ec]/95 backdrop-blur dark:border-nuit-800 dark:bg-nuit-950/95">
          <div className="mx-auto flex max-w-xl">
            {guide
              ? guideTabs.map((tab) => (
                  <NavLink key={tab.to} to={tab.to} end={tab.to === '/guide'} className={tabCls}>
                    <span className="text-lg leading-none">{tab.icon}</span>{tab.label}
                    {tab.to === '/guide/ecoute' && unread > 0 && <Badge n={unread} />}
                  </NavLink>
                ))
              : memberTabs.map((tab) => (
                  <NavLink key={tab.to} to={tab.to} end={tab.to === '/'} className={tabCls}>
                    <span className="text-xl leading-none">{tab.icon}</span>{t(tab.key)}
                    {tab.to === '/ecoute' && unread > 0 && !isGuide && <Badge n={unread} />}
                  </NavLink>
                ))}
          </div>
        </nav>
      )}
    </div>
  )
}

function Badge({ n }: { n: number }) {
  return <span className="absolute right-[calc(50%-18px)] top-1 min-w-[16px] rounded-full bg-eau-500 px-1 text-[10px] text-white">{n}</span>
}
