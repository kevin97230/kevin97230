import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { formatDuration } from '../lib/dates'
import { CONTENT_SELECT, type Content, type ContentKind } from '../lib/types'
import { Empty, Page, Spinner } from '../components/ui'

const KINDS: ContentKind[] = ['meditation', 'poesie', 'rituel', 'astuce']

export default function Bibliotheque() {
  const { t } = useAuth()
  const [items, setItems] = useState<Content[] | null>(null)
  const [themes, setThemes] = useState<{ id: string; name: string }[]>([])
  const [params, setParams] = useSearchParams()
  const theme = params.get('theme')
  const setTheme = (id: string | null) => setParams(id ? { theme: id } : {}, { replace: true })
  const [kind, setKind] = useState<ContentKind | null>(null)

  useEffect(() => {
    supabase.from('contents').select(CONTENT_SELECT).eq('in_library', true).order('created_at', { ascending: false })
      .then(({ data }) => setItems((data as Content[]) ?? []))
    supabase.from('themes').select('id,name').order('position').then(({ data }) => setThemes(data ?? []))
  }, [])

  const filtered = useMemo(() => (items ?? []).filter((c) =>
    (!theme || c.theme_id === theme) && (!kind || c.kind === kind)), [items, theme, kind])

  if (!items) return <Spinner />

  const chip = (active: boolean) => `shrink-0 rounded-full px-4 py-1.5 text-sm transition ${active ? 'bg-eau-500 text-white dark:bg-eau-600' : 'bg-eau-100/70 text-eau-800 dark:bg-nuit-800 dark:text-eau-100'}`

  return (
    <Page title={t('biblio.title')}>
      <Link to="/methode" className="-mt-3 block text-sm text-eau-700 underline dark:text-eau-200">{t('methode.link')}</Link>
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        <button className={chip(!theme)} onClick={() => setTheme(null)}>{t('biblio.all')}</button>
        {themes.map((th) => <button key={th.id} className={chip(theme === th.id)} onClick={() => setTheme(th.id)}>{th.name}</button>)}
      </div>
      <div className="-mx-5 -mt-3 flex gap-2 overflow-x-auto px-5">
        {KINDS.map((k) => (
          <button key={k} onClick={() => setKind(kind === k ? null : k)}
            className={`shrink-0 rounded-full border px-3 py-1 text-xs ${kind === k ? 'border-eau-500 text-eau-700 dark:text-eau-200' : 'border-transparent opacity-60'}`}>
            {t(`kind.${k}`)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? <Empty>{t('biblio.empty')}</Empty> : (
        <ul className="space-y-3">
          {filtered.map((c) => (
            <li key={c.id}>
              <Link to={`/bibliotheque/${c.id}`} className="card flex items-center gap-4 !p-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-eau-100 text-xl text-eau-700 dark:bg-nuit-800 dark:text-eau-200">
                  {c.kind === 'poesie' ? '❦' : c.kind === 'astuce' ? '✦' : c.kind === 'rituel' ? '☾' : '◌'}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-poesie text-xl">{c.title}</span>
                  <span className="text-xs opacity-60">
                    {t(`kind.${c.kind}`)}{c.theme ? ` · ${c.theme.name}` : ''}{c.audio?.duration_seconds ? ` · ${formatDuration(c.audio.duration_seconds)}` : ''}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Page>
  )
}
