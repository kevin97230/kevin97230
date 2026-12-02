import { useEffect, useState, type FormEvent } from 'react'
import { callFunction, supabase } from '../../lib/supabase'
import { formatDateTime } from '../../lib/dates'
import type { Post } from '../../lib/types'
import { PostCard } from '../../components/PostCard'
import { Page, Spinner } from '../../components/ui'

export default function GuideCercle() {
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [kind, setKind] = useState<'publication' | 'seance_live'>('publication')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [liveUrl, setLiveUrl] = useState('')
  const [liveAt, setLiveAt] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    const { data } = await supabase.from('posts').select('*').order('created_at', { ascending: false }).limit(100)
    setPosts((data as Post[]) ?? [])
  }
  useEffect(() => { void load() }, [])

  const publish = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const { data: u } = await supabase.auth.getUser()
    const { data } = await supabase.from('posts').insert({
      author_id: u.user!.id, kind, status: 'publie', title: title.trim() || null, body: body.trim(),
      live_url: kind === 'seance_live' ? liveUrl.trim() : null,
      live_at: kind === 'seance_live' && liveAt ? new Date(liveAt).toISOString() : null,
      published_at: new Date().toISOString(),
    }).select('id').single()
    if (data) callFunction('notify', { post_id: data.id }).catch(() => undefined)
    setTitle(''); setBody(''); setLiveUrl(''); setLiveAt(''); setBusy(false)
    await load()
  }

  const moderate = async (id: string, status: 'publie' | 'refuse') => {
    await supabase.from('posts').update({ status, published_at: status === 'publie' ? new Date().toISOString() : null }).eq('id', id)
    await load()
  }
  const remove = async (id: string) => {
    if (!window.confirm('Supprimer cette publication et ses commentaires ?')) return
    await supabase.from('posts').delete().eq('id', id); await load()
  }

  if (!posts) return <Spinner />
  const pending = posts.filter((p) => p.status === 'en_attente')
  const published = posts.filter((p) => p.status === 'publie')

  return (
    <Page title="Le Cercle" eyebrow="Publier et modérer">
      {pending.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-2xl">Témoignages à lire ({pending.length})</h2>
          {pending.map((p) => (
            <div key={p.id} className="card space-y-3">
              <p className="text-xs opacity-60">{formatDateTime(p.created_at)}</p>
              <p className="whitespace-pre-line">{p.body}</p>
              <div className="flex gap-2">
                <button className="btn-ghost flex-1" onClick={() => moderate(p.id, 'refuse')}>Ne pas publier</button>
                <button className="btn-primary flex-1" onClick={() => moderate(p.id, 'publie')}>Publier</button>
              </div>
            </div>
          ))}
        </section>
      )}

      <form onSubmit={publish} className="card space-y-3">
        <div className="flex gap-2">
          <button type="button" className={kind === 'publication' ? 'btn-primary flex-1' : 'btn-ghost flex-1'} onClick={() => setKind('publication')}>Publication</button>
          <button type="button" className={kind === 'seance_live' ? 'btn-primary flex-1' : 'btn-ghost flex-1'} onClick={() => setKind('seance_live')}>Séance en direct</button>
        </div>
        <input className="input" placeholder="Titre (facultatif)" value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea className="input min-h-[120px]" placeholder="Ton message au cercle…" value={body} onChange={(e) => setBody(e.target.value)} required={kind === 'publication'} />
        {kind === 'seance_live' && (
          <>
            <label className="block"><span className="label">Date et heure</span>
              <input className="input" type="datetime-local" required value={liveAt} onChange={(e) => setLiveAt(e.target.value)} /></label>
            <label className="block"><span className="label">Lien de la séance (Zoom, Meet…)</span>
              <input className="input" type="url" required placeholder="https://" value={liveUrl} onChange={(e) => setLiveUrl(e.target.value)} /></label>
          </>
        )}
        <button className="btn-primary w-full" disabled={busy}>Publier</button>
      </form>

      <section className="space-y-3">
        <h2 className="text-2xl">Publié</h2>
        {published.map((p) => <PostCard key={p.id} post={p} onDelete={() => remove(p.id)} />)}
      </section>
    </Page>
  )
}
