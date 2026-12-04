// Rappel de la méditation du jour (parcours en étapes de 7 jours).
// Appelée par la tâche planifiée (en-tête x-cron-secret) à 8 h et à 20 h, heure de Martinique :
//   { moment: 'matin' | 'soir', dry_run?: boolean }
//  · matin : à chaque membre dont l'étape est en cours et la méditation du jour pas encore faite,
//            et à ceux dont l'étape suivante vient de s'ouvrir ;
//  · soir  : seulement à ceux qui n'ont toujours pas fait leur méditation du jour.
// TEORA peut aussi l'appeler (connecté) avec dry_run pour voir qui serait prévenu.
import webpush from 'npm:web-push@3.6.7'
import { adminClient, handler, HttpError, json, requireUser } from '../_shared/utils.ts'

const JOURS = 7

function aujourdhuiMartinique(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Martinique' }).format(new Date())
}

type Parcours = { user_id: string; etape: number; etape_debut: string | null; prochaine_des: string | null }
type Membre = { id: string; tutoiement: boolean; access_ends_at: string | null }

Deno.serve(handler(async (req) => {
  const admin = adminClient()
  const cronSecret = Deno.env.get('CRON_SECRET')
  const viaCron = Boolean(cronSecret) && req.headers.get('x-cron-secret') === cronSecret
  if (!viaCron) {
    const { user } = await requireUser(req)
    const { data: p } = await admin.from('profiles').select('role').eq('id', user.id).single()
    if (p?.role !== 'guide') throw new HttpError(403, 'Réservé à TEORA')
  }

  const body = await req.json().catch(() => ({}))
  const moment: 'matin' | 'soir' = body.moment === 'soir' ? 'soir' : 'matin'
  const dryRun = body.dry_run === true || !viaCron
  const today = aujourdhuiMartinique()

  const [{ data: membres }, { data: parcours }, { data: jours }, { data: etapes }] = await Promise.all([
    admin.from('profiles').select('id,tutoiement,access_ends_at').eq('role', 'member').eq('status', 'active').not('consent_at', 'is', null),
    admin.from('parcours').select('user_id,etape,etape_debut,prochaine_des'),
    admin.from('parcours_jours').select('user_id,day,etape').gte('day', new Date(Date.now() - 40 * 86400_000).toISOString().slice(0, 10)),
    admin.from('contents').select('parcours_etape').eq('kind', 'meditation').eq('published', true).not('parcours_etape', 'is', null),
  ])
  const dispo = new Set((etapes ?? []).map((e: { parcours_etape: number }) => e.parcours_etape))
  const actifs = new Map<string, Membre>()
  for (const m of (membres ?? []) as Membre[]) if (!m.access_ends_at || m.access_ends_at >= today) actifs.set(m.id, m)

  const envois: { user_id: string; title: string; body: string }[] = []
  for (const p of (parcours ?? []) as Parcours[]) {
    const m = actifs.get(p.user_id)
    if (!m) continue
    const v = (a: string, b: string) => (m.tutoiement ? a : b)
    const siens = (jours ?? []).filter((j: { user_id: string }) => j.user_id === p.user_id) as { day: string; etape: number }[]

    if (p.etape_debut && p.etape_debut <= today) {
      if (siens.some((j) => j.day === today)) continue // déjà faite
      const faits = siens.filter((j) => j.etape === p.etape && j.day >= p.etape_debut!).length
      const jour = Math.min(faits + 1, JOURS)
      envois.push(moment === 'matin'
        ? { user_id: p.user_id, title: v('Ta méditation du jour', 'Votre méditation du jour'), body: v(
            `Étape ${p.etape} · jour ${jour} sur ${JOURS}. Prends ce moment pour toi aujourd’hui 🌿`,
            `Étape ${p.etape} · jour ${jour} sur ${JOURS}. Prenez ce moment pour vous aujourd’hui 🌿`) }
        : { user_id: p.user_id, title: v('Ta méditation n’est pas encore faite', 'Votre méditation n’est pas encore faite'), body: v(
            `Étape ${p.etape} · jour ${jour} sur ${JOURS}. Il est encore temps : chaque jour compte pour l’efficacité de la méditation.`,
            `Étape ${p.etape} · jour ${jour} sur ${JOURS}. Il est encore temps : chaque jour compte pour l’efficacité de la méditation.`) })
    } else if (!p.etape_debut && moment === 'matin' && (!p.prochaine_des || p.prochaine_des <= today) && dispo.has(p.etape)) {
      envois.push({ user_id: p.user_id, title: 'Le parcours de méditation', body: v(
        `L’étape ${p.etape} est ouverte. Tu peux la commencer aujourd’hui.`,
        `L’étape ${p.etape} est ouverte. Vous pouvez la commencer aujourd’hui.`) })
    }
  }

  if (dryRun) return json({ moment, today, a_prevenir: envois.length, envois: envois.map((e) => ({ title: e.title, body: e.body })) })
  if (!Deno.env.get('VAPID_PRIVATE_KEY')) return json({ ok: true, skipped: 'push non configuré' })
  webpush.setVapidDetails(
    Deno.env.get('VAPID_SUBJECT') ?? 'mailto:contact@example.org',
    Deno.env.get('VAPID_PUBLIC_KEY') ?? '',
    Deno.env.get('VAPID_PRIVATE_KEY') ?? '',
  )

  let sent = 0
  for (const e of envois) {
    const { data: subs } = await admin.from('push_subscriptions').select('id,endpoint,p256dh,auth').eq('user_id', e.user_id)
    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ title: e.title, body: e.body, url: '/meditation' }), { TTL: 6 * 3600 })
        sent++
      } catch (err) {
        const code = (err as { statusCode?: number }).statusCode
        if (code === 404 || code === 410) await admin.from('push_subscriptions').delete().eq('id', s.id)
      }
    }
  }
  return json({ moment, today, a_prevenir: envois.length, sent })
}))
