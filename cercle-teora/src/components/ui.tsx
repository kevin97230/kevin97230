import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'

export function Page({ title, eyebrow, children, back }: { title?: string; eyebrow?: string; children: ReactNode; back?: string }) {
  return (
    <main className="mx-auto w-full max-w-xl px-5 pb-32 pt-4">
      {back && <Link to={back} className="mb-4 inline-block text-sm text-eau-700 dark:text-eau-200">← Retour</Link>}
      {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
      {title && <h1 className="mb-6 text-[34px] leading-tight">{title}</h1>}
      <div className="space-y-6">{children}</div>
    </main>
  )
}

export function Spinner() {
  const { t } = useAuthSafe()
  return (
    <div className="flex min-h-[50vh] items-center justify-center" role="status">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-eau-300 border-t-transparent" />
      <span className="sr-only">{t}</span>
    </div>
  )
}
function useAuthSafe() {
  try { return { t: useAuth().t('common.loading') } } catch { return { t: 'Un instant…' } }
}

export function MedicalNotice({ className = '' }: { className?: string }) {
  const { t } = useAuth()
  return (
    <p className={`rounded-2xl border border-eau-200/70 px-4 py-3 text-xs leading-relaxed text-eau-800/80 dark:border-eau-900 dark:text-eau-100/60 ${className}`}>
      ⚕︎ {t('medical.short')}
    </p>
  )
}

export function ErrorText({ children }: { children?: ReactNode }) {
  if (!children) return null
  return <p className="text-sm text-rose-700 dark:text-rose-300">{children}</p>
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-10 text-center font-poesie text-xl italic text-eau-700/80 dark:text-eau-200/60">{children}</p>
}
