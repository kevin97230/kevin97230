// Notifications Web Push :
//  - message dans L'Écoute → au membre (si le guide répond) ou au guide
//  - témoignage soumis → au guide
//  - nouvelle publication du guide → aux membres actifs
import webpush from 'npm:web-push@3.6.7'
import { adminClient, handler, HttpError, json, requireUser } from '../_shared/utils.ts'

webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT') ?? 'mailto:contact@example.org',
  Deno.env.get('VAPID_PUBLIC_KEY') ?? '',
  Deno.env.get('VAPID_PRIVATE_KEY') ?? '',
)

type Recipient = { id: string; tutoiement: boolean }

Deno.serve(handler(async (req) => {
  if (!Deno.env.get('VAPID_PRIVATE_KEY')) return json({ ok: true, skipped: 'push non configuré' })
  const { user } = await requireUser(req)
  const admin = adminClient()
  const body = await req.json()

  const guides = async (): Promise<Recipient[]> =>
    (await admin.from('profiles').select('id,tutoiement').eq('role', 'guide')).data ?? []

  let recipients: Recipient[] = []
  let payload: (r: Recipient) => { title: string; body: string; url: string }

  if (body.message_id) {
    const { data: m } = await admin.from('ecoute_messages').select('member_id,sender_id,from_guide').eq('id', body.message_id).single()
    if (!m || m.sender_id !== user.id) throw new HttpError(403, 'Interdit')
    if (m.from_guide) {
      recipients = (await admin.from('profiles').select('id,tutoiement').eq('id', m.member_id)).data ?? []
      payload = (r) => ({ title: 'L’Écoute', body: r.tutoiement ? 'Le guide t’a répondu 🌿' : 'Le guide vous a répondu 🌿', url: '/ecoute' })
    } else {
      recipients = await guides()
      payload = () => ({ title: 'L’Écoute', body: 'Un membre a déposé un message.', url: `/guide/ecoute/${m.member_id}` })
    }
  } else if (body.testimony_id) {
    const { data: p } = await admin.from('posts').select('author_id').eq('id', body.testimony_id).single()
    if (!p || p.author_id !== user.id) throw new HttpError(403, 'Interdit')
    recipients = await guides()
    payload = () => ({ title: 'Le Cercle', body: 'Un témoignage attend ta lecture.', url: '/guide/cercle' })
  } else if (body.post_id) {
    const { data: me } = await admin.from('profiles').select('role').eq('id', user.id).single()
    if (me?.role !== 'guide') throw new HttpError(403, 'Interdit')
    const today = new Date().toISOString().slice(0, 10)
    recipients = ((await admin.from('profiles').select('id,tutoiement,access_ends_at')
      .eq('role', 'member').eq('status', 'active')).data ?? [])
      .filter((r: { access_ends_at: string | null }) => !r.access_ends_at || r.access_ends_at >= today)
    payload = () => ({ title: 'Le Cercle', body: 'Le guide a partagé un mot avec le cercle.', url: '/cercle' })
  } else {
    throw new HttpError(400, 'Rien à notifier')
  }

  let sent = 0
  for (const r of recipients) {
    const { data: subs } = await admin.from('push_subscriptions').select('id,endpoint,p256dh,auth').eq('user_id', r.id)
    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload!(r)), { TTL: 86400 })
        sent++
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode
        if (code === 404 || code === 410) await admin.from('push_subscriptions').delete().eq('id', s.id)
      }
    }
  }
  return json({ ok: true, sent })
}))
