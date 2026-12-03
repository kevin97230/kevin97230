import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../../lib/supabase'
import { Empty, ErrorText, Page, Spinner } from '../../components/ui'

interface Hit {
  course_id: string
  course_title: string
  origin_title: string | null
  scanned: boolean
  page: number
  content: string
  score: number
}

interface Course { id: string; title: string; scanned: boolean; page_count: number }

/** Extrait autour du premier mot cherché (comparaison sans accents ni majuscules) */
function excerpt(text: string, q: string, size = 420): string {
  const flat = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  const clean = text.replace(/\s+/g, ' ').trim()
  const words = flat(q).split(/[\s-]+/).filter((w) => w.length > 2)
  const hay = flat(clean)
  const at = words.map((w) => hay.indexOf(w)).filter((i) => i >= 0).sort((a, b) => a - b)[0] ?? 0
  const start = Math.max(0, at - size / 3)
  return (start > 0 ? '… ' : '') + clean.slice(start, start + size) + (start + size < clean.length ? ' …' : '')
}

/** Cours Ki-Tuni : recherche dans la base de connaissances du guide */
export default function GuideCours() {
  const [courses, setCourses] = useState<Course[] | null>(null)
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<Hit[] | null>(null)
  const [searched, setSearched] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.from('kituni_courses').select('id,title,scanned,page_count').order('position')
      .then(({ data, error }) => {
        if (error) setError('Les cours ne sont pas accessibles pour le moment.')
        setCourses((data as Course[]) ?? [])
      })
  }, [])

  const search = async (e: FormEvent) => {
    e.preventDefault()
    const query = q.trim()
    if (query.length < 2) return
    setBusy(true); setError('')
    const { data, error } = await supabase.rpc('search_kituni', { q: query, k: 15 })
    setBusy(false)
    if (error) { setError('La recherche n’a pas fonctionné. Réessaie dans un instant.'); return }
    setHits((data as Hit[]) ?? []); setSearched(query)
  }

  if (!courses) return <Spinner />

  return (
    <Page back="/guide" title="Cours Ki-Tuni" eyebrow="Base de connaissances">
      <p className="text-sm opacity-80">
        Cherche un mot ou une notion dans tes {courses.length} cours. Accents et traits d’union sont facultatifs
        (« Mpinanza » trouve « Mpina-Nza »). Ces textes ne sont visibles que par toi.
      </p>

      <form onSubmit={search} className="card flex gap-2 !p-4">
        <input className="input" type="search" placeholder="ex. Kazayu, Sceau isfétique, Ba-Mbazi…"
               value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn-primary shrink-0" disabled={busy}>{busy ? '…' : 'Chercher'}</button>
      </form>
      <ErrorText>{error}</ErrorText>

      {hits && hits.length === 0 && <Empty>Rien trouvé pour « {searched} ».</Empty>}
      {hits && hits.map((h) => (
        <article key={h.course_id + h.page} className="card space-y-2">
          <p className="eyebrow">{h.course_title} · page {h.page}</p>
          <p className="whitespace-pre-line text-sm leading-relaxed">{excerpt(h.content, searched)}</p>
          {h.scanned && (
            <p className="text-xs opacity-70">
              Diapositive scannée : texte reconnu automatiquement, à vérifier sur le PDF avant de citer.
            </p>
          )}
        </article>
      ))}

      {!hits && (
        <section className="card space-y-1">
          <p className="eyebrow mb-2">Cours importés</p>
          {courses.length === 0 && <p className="text-sm opacity-70">Aucun cours importé pour l’instant.</p>}
          {courses.map((c) => (
            <p key={c.id} className="text-sm">
              {c.title} <span className="opacity-60">· {c.page_count} p.{c.scanned ? ' · scanné' : ''}</span>
            </p>
          ))}
        </section>
      )}
    </Page>
  )
}
