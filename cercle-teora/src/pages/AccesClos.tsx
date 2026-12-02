import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { Page } from '../components/ui'

export default function AccesClos() {
  const { t, hasAccess, profile } = useAuth()
  if (hasAccess) return <Navigate to="/" replace />
  const paused = profile?.status === 'paused'
  return (
    <Page>
      <div className="pt-10 text-center">
        <p className="mb-6 text-5xl text-eau-400">❦</p>
        <h1 className="mb-6 text-4xl">{paused ? 'En pause' : t('clos.title')}</h1>
        <p className="mx-auto max-w-sm font-poesie text-xl leading-relaxed">{paused ? t('clos.paused') : t('clos.body')}</p>
      </div>
      <div className="flex flex-col gap-3 pt-6">
        <Link to="/journal" className="btn-ghost">{t('moi.journal')}</Link>
        <Link to="/pratique" className="btn-ghost">{t('pratique.title')}</Link>
        <Link to="/moi" className="btn-ghost">{t('moi.title')}</Link>
      </div>
    </Page>
  )
}
