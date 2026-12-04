import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import type { Theme } from '../lib/types'
import { MedicalNotice, Page, Spinner } from '../components/ui'

/** La méthode Makuku Matatu : ses repères, décrits par le guide */
export default function Methode() {
  const { t, hasAccess } = useAuth()
  const [themes, setThemes] = useState<Theme[] | null>(null)
  useEffect(() => {
    supabase.from('themes').select('*').eq('is_method', true).order('position')
      .then(({ data }) => setThemes((data as Theme[]) ?? []))
  }, [])
  if (!themes) return <Spinner />
  return (
    <Page title={t('methode.title')}>
      <p className="font-poesie text-xl leading-relaxed opacity-90">{t('methode.intro')}</p>
      {themes.map((th) => (
        <section key={th.id} className="card">
          <h2 className="mb-3 text-3xl">{th.name}</h2>
          <p className="whitespace-pre-line leading-relaxed">{th.description || <em className="opacity-60">{t('methode.soon')}</em>}</p>
          {hasAccess && (
            <Link to={`/bibliotheque?theme=${th.id}`} className="mt-4 inline-block text-sm text-eau-700 underline dark:text-eau-200">
              {t('methode.explore')} →
            </Link>
          )}
        </section>
      ))}
      <MedicalNotice />
    </Page>
  )
}
