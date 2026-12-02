import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { formatDateTime } from '../../lib/dates'
import { Empty, Page, Spinner } from '../../components/ui'

interface ThreadRow { member_id: string; display_name: string; email: string; last_at: string; last_body: string; unread: number }

export default function GuideEcoute() {
  const [rows, setRows] = useState<ThreadRow[] | null>(null)
  useEffect(() => { supabase.rpc('guide_threads').then(({ data }) => setRows((data as ThreadRow[]) ?? [])) }, [])
  if (!rows) return <Spinner />
  return (
    <Page title="L’Écoute" eyebrow="Fils privés avec chaque membre">
      {rows.length === 0 ? <Empty>Aucun message pour le moment.</Empty> : (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.member_id}>
              <Link to={`/guide/ecoute/${r.member_id}`} className="card flex items-start gap-3 !p-4">
                <span className="min-w-0 flex-1">
                  <span className="block font-poesie text-xl">{r.display_name || r.email}</span>
                  <span className="block truncate text-sm opacity-70">{r.last_body}</span>
                  <span className="text-[11px] opacity-50">{formatDateTime(r.last_at)}</span>
                </span>
                {r.unread > 0 && <span className="rounded-full bg-eau-500 px-2 py-0.5 text-xs text-white">{r.unread}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="text-center text-sm opacity-70">Pour écrire en premier à un membre, ouvre sa fiche dans « Membres ».</p>
    </Page>
  )
}
