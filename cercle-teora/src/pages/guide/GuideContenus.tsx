import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { formatDuration } from '../../lib/dates'
import { CONTENT_SELECT, type Content } from '../../lib/types'
import { Page, Spinner } from '../../components/ui'

const KIND_LABEL = { poesie: 'Poésie', meditation: 'Méditation', rituel: 'Rituel', astuce: 'Astuce' }

export default function GuideContenus() {
  const [items, setItems] = useState<Content[] | null>(null)
  useEffect(() => {
    supabase.from('contents').select(CONTENT_SELECT).order('created_at', { ascending: false })
      .then(({ data }) => setItems((data as Content[]) ?? []))
  }, [])
  if (!items) return <Spinner />
  return (
    <Page title="Contenus">
      <Link to="/guide/contenus/nouveau" className="btn-primary w-full">＋ Nouveau contenu</Link>
      <Link to="/guide/themes" className="btn-ghost w-full">Thèmes et méthode Makuku Matatu</Link>
      <ul className="space-y-2">
        {items.map((c) => (
          <li key={c.id}>
            <Link to={`/guide/contenus/${c.id}`} className="card block !p-4">
              <p className="font-poesie text-xl">{c.title}</p>
              <p className="text-xs opacity-60">
                {KIND_LABEL[c.kind]}{c.parcours_etape ? ` · Parcours, étape ${c.parcours_etape}` : ''}{c.theme ? ` · ${c.theme.name}` : ''}
                {c.audio ? ` · 🎧 ${c.audio.duration_seconds ? formatDuration(c.audio.duration_seconds) : 'audio'}` : ''}
                {!c.published ? ' · brouillon' : ''}{!c.in_library ? ' · hors bibliothèque' : ''}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  )
}
