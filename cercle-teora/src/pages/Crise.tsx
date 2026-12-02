import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { CRISIS } from '../config'

export default function Crise() {
  const { t, isGuide } = useAuth()
  const nav = useNavigate()
  return (
    <main className="mx-auto max-w-xl px-5 pb-16 pt-6">
      <button onClick={() => nav(-1)} className="mb-6 text-sm text-eau-700 dark:text-eau-200">← {t('common.back')}</button>
      <h1 className="mb-4 text-4xl">{t('crise.title')}</h1>
      <p className="mb-8 text-lg leading-relaxed">{t('crise.intro')}</p>

      {isGuide && !CRISIS.verified && (
        <p className="mb-6 rounded-2xl bg-amber-100 p-3 text-sm text-amber-900">
          Visible uniquement par le guide : ces numéros doivent être vérifiés avant la mise en ligne
          (voir <code>src/config.ts</code>, réglage <code>CRISIS.verified</code>).
        </p>
      )}

      <ul className="space-y-3">
        {CRISIS.numbers.map((n) => (
          <li key={n.number}>
            <a href={`tel:${n.number}`} className="card flex items-center gap-5 !p-4 active:scale-[.99]">
              <span className="min-w-[4.5rem] font-poesie text-5xl text-eau-600 dark:text-eau-300">{n.number}</span>
              <span>
                <span className="block font-medium">{t('crise.call')} {n.number}</span>
                <span className="text-sm opacity-70">{n.label}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>

      <p className="mt-8 text-sm leading-relaxed opacity-80">{t('crise.guide')}</p>
      <p className="mt-3 text-sm leading-relaxed opacity-80">{t('medical.short')}</p>
    </main>
  )
}
