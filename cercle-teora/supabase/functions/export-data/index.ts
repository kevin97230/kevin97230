// RGPD — export de toutes les données du membre (JSON).
// Les vocaux sont fournis via des liens valables 24 h.
import { adminClient, handler, json, requireUser } from '../_shared/utils.ts'

Deno.serve(handler(async (req) => {
  const { user } = await requireUser(req)
  const admin = adminClient()
  const uid = user.id
  const q = (table: string, col = 'user_id', cols = '*') => admin.from(table).select(cols).eq(col, uid).then((r) => r.data ?? [])

  const [profile, journal, practice, messages, posts, comments, reactions, listens, devices, periods, progress, birth, natal, ciel, presence, parcours, parcoursJours, parcoursEvts, phrases] = await Promise.all([
    admin.from('profiles').select('id,email,display_name,status,access_type,access_ends_at,tutoiement,consent_at,consent_version,ciel_mode,mvila,created_at').eq('id', uid).single().then((r) => r.data),
    q('journal_entries'), q('practice_logs'),
    q('ecoute_messages', 'member_id', 'id,from_guide,body,audio_path,duration_seconds,created_at'),
    q('posts', 'author_id'), q('post_comments', 'author_id'), q('post_reactions'),
    q('listen_events', 'user_id', 'audio_id,created_at'), q('device_sessions', 'user_id', 'label,created_at,last_seen_at'),
    q('access_periods'), q('playback_progress'),
    q('birth_data'), q('natal_charts'), q('horoscope_personnel', 'user_id', 'day,body,sources,transits,status'),
    q('member_activity', 'user_id', 'day,seconds'),
    q('parcours'), q('parcours_jours', 'user_id', 'day,etape'), q('parcours_evenements', 'user_id', 'day,etape,kind'),
    q('meditation_phrases', 'user_id', 'programme_week,emotion,etats_esprit,reconnaissance,admission,declaration,abandon,gratitude,created_at,updated_at'),
  ])

  const withLinks = await Promise.all((messages as unknown as Array<Record<string, unknown>>).map(async (m) => {
    if (!m.audio_path) return m
    const s = await admin.storage.from('voice').createSignedUrl(String(m.audio_path), 86400)
    return { ...m, audio_url_24h: s.data?.signedUrl ?? null }
  }))

  return json({
    exported_at: new Date().toISOString(),
    profile, journal, practice, ecoute_messages: withLinks, posts, comments, reactions,
    listen_events: listens, devices, access_periods: periods, playback_progress: progress,
    naissance: birth, theme_natal: natal, ciel_du_jour_personnel: ciel, temps_de_connexion: presence,
    parcours_meditation: { parcours, jours: parcoursJours, evenements: parcoursEvts },
    phrases_de_meditation: phrases,
  })
}))
