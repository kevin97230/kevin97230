import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import type { Post } from '../lib/types'
import { PostCard } from '../components/PostCard'
import { Empty, Page, Spinner } from '../components/ui'

export default function Cercle() {
  const { t, session } = useAuth()
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [writing, setWriting] = useState(false)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    const { data } = await supabase.from('posts').select('*').neq('status', 'refuse').order('created_at', { ascending: false }).limit(50)
    setPosts((data as Post[]) ?? [])
  }
  useEffect(() => { void load() }, [])

  const share = async (e: FormEvent) => {
    e.preventDefault()
    if (!session || !text.trim()) return
    setBusy(true)
    const { data, error } = await supabase.from('posts')
      .insert({ author_id: session.user.id, kind: 'temoignage', status: 'en_attente', body: text.trim() }).select('id').single()
    setBusy(false)
    if (!error) {
      setText(''); setWriting(false); await load()
      supabase.functions.invoke('notify', { body: { testimony_id: data.id } }).catch(() => undefined)
    }
  }

  if (!posts) return <Spinner />

  const upcomingLives = posts.filter((p) => p.kind === 'seance_live' && p.live_at && new Date(p.live_at) > new Date(Date.now() - 3 * 3600_000))
  const feed = posts.filter((p) => !upcomingLives.includes(p))

  return (
    <Page title={t('cercle.title')}>
      {upcomingLives.map((p) => <PostCard key={p.id} post={p} />)}

      {writing ? (
        <form onSubmit={share} className="card space-y-3">
          <p className="text-sm opacity-80">{t('cercle.share_hint')}</p>
          <textarea className="input min-h-[140px]" value={text} onChange={(e) => setText(e.target.value)} autoFocus />
          <div className="flex gap-2">
            <button type="button" className="btn-ghost flex-1" onClick={() => setWriting(false)}>{t('common.cancel')}</button>
            <button className="btn-primary flex-1" disabled={busy || !text.trim()}>{t('ecoute.send')}</button>
          </div>
        </form>
      ) : (
        <button className="btn-ghost w-full" onClick={() => setWriting(true)}>✍︎ {t('cercle.share')}</button>
      )}

      {feed.length === 0 ? <Empty>{t('cercle.empty')}</Empty> : feed.map((p) => <PostCard key={p.id} post={p} />)}
    </Page>
  )
}
