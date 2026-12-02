import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { formatDateTime } from '../lib/dates'
import type { Post } from '../lib/types'

const EMOJIS = ['🙏', '🤍', '🌿', '✨'] as const

interface Reaction { emoji: string; user_id: string }
interface Comment { id: string; body: string; author_id: string | null; created_at: string; author?: { display_name: string } | null }

export function PostCard({ post, authorName, onDelete }: { post: Post; authorName?: string; onDelete?: () => void }) {
  const { t, session, isGuide } = useAuth()
  const [reactions, setReactions] = useState<Reaction[]>([])
  const [comments, setComments] = useState<Comment[] | null>(null)
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const uid = session?.user.id
  const published = post.status === 'publie'

  useEffect(() => {
    if (!published) return
    supabase.from('post_reactions').select('emoji,user_id').eq('post_id', post.id).then(({ data }) => setReactions(data ?? []))
    supabase.from('post_comments').select('id', { count: 'exact', head: true }).eq('post_id', post.id)
      .then(({ count }) => { if (count === 0) setComments([]) })
  }, [post.id, published])

  const loadComments = async () => {
    // Les prénoms des membres ne sont visibles que du guide (RLS) : sinon « Un membre du cercle »
    const { data } = await supabase.from('post_comments').select('id,body,author_id,created_at').eq('post_id', post.id).order('created_at')
    setComments(data ?? [])
  }

  const toggleReaction = async (emoji: string) => {
    if (!uid) return
    const mine = reactions.some((r) => r.emoji === emoji && r.user_id === uid)
    if (mine) {
      setReactions((r) => r.filter((x) => !(x.emoji === emoji && x.user_id === uid)))
      await supabase.from('post_reactions').delete().match({ post_id: post.id, user_id: uid, emoji })
    } else {
      setReactions((r) => [...r, { emoji, user_id: uid }])
      await supabase.from('post_reactions').insert({ post_id: post.id, user_id: uid, emoji })
    }
  }

  const comment = async (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim() || !uid) return
    const { error } = await supabase.from('post_comments').insert({ post_id: post.id, author_id: uid, body: text.trim() })
    if (!error) { setText(''); await loadComments() }
  }

  const removeComment = async (id: string) => {
    await supabase.from('post_comments').delete().eq('id', id)
    await loadComments()
  }

  const isLive = post.kind === 'seance_live'
  const isTestimony = post.kind === 'temoignage'

  return (
    <article className="card">
      <p className="eyebrow mb-2">
        {isLive ? t('cercle.live') : isTestimony ? t('cercle.testimony') : (authorName ?? 'Le guide')} · {formatDateTime(post.published_at ?? post.created_at)}
      </p>
      {post.title && <h2 className="mb-2 text-2xl">{post.title}</h2>}
      {post.body && <p className="whitespace-pre-line leading-relaxed">{post.body}</p>}
      {isLive && post.live_at && (
        <p className="mt-3 font-medium">🕯 {new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(post.live_at))}</p>
      )}
      {isLive && post.live_url && (
        <a href={post.live_url} target="_blank" rel="noopener noreferrer" className="btn-primary mt-4">{t('cercle.join')} ↗</a>
      )}
      {!published && <p className="mt-3 text-xs italic opacity-70">⏳ {t('cercle.pending')}</p>}

      {published && (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {EMOJIS.map((e) => {
              const n = reactions.filter((r) => r.emoji === e).length
              const mine = reactions.some((r) => r.emoji === e && r.user_id === uid)
              return (
                <button key={e} onClick={() => toggleReaction(e)}
                  className={`rounded-full px-3 py-1 text-sm transition ${mine ? 'bg-eau-200 dark:bg-eau-800' : 'bg-eau-50 dark:bg-nuit-800'}`}>
                  {e}{n > 0 && <span className="ml-1 text-xs opacity-70">{n}</span>}
                </button>
              )
            })}
            <button className="ml-auto text-sm underline opacity-70" onClick={() => { setOpen(!open); if (!open) void loadComments() }}>
              {t('cercle.comment')}{comments && comments.length > 0 ? ` (${comments.length})` : ''}
            </button>
            {isGuide && onDelete && <button className="text-xs text-rose-600 underline" onClick={onDelete}>Supprimer</button>}
          </div>
          {open && (
            <div className="mt-4 space-y-3 border-t border-eau-100 pt-4 dark:border-nuit-800">
              {comments?.map((c) => (
                <div key={c.id} className="text-sm">
                  <p className="whitespace-pre-line">{c.body}</p>
                  <p className="text-[11px] opacity-50">
                    {c.author_id === uid ? 'Toi' : 'Un membre du cercle'} · {formatDateTime(c.created_at)}
                    {(c.author_id === uid || isGuide) && <button className="ml-2 underline" onClick={() => removeComment(c.id)}>retirer</button>}
                  </p>
                </div>
              ))}
              <form onSubmit={comment} className="flex gap-2">
                <input className="input !py-2" placeholder={t('cercle.comment_placeholder')} value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} />
                <button className="btn-soft shrink-0" disabled={!text.trim()}>➤</button>
              </form>
            </div>
          )}
        </>
      )}
    </article>
  )
}
