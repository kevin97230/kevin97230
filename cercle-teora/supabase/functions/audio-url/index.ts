// Génère un lien signé de courte durée pour un audio, APRÈS vérification
// de l'accès du membre (begin_listen vérifie l'accès, l'appareil et
// journalise l'écoute). Aucun lien permanent n'est jamais exposé.
//
// Filigrane futur : begin_listen renvoie déjà la version propre au membre
// (table audio_renditions) si elle existe — rien à changer ici.
import { adminClient, handler, HttpError, json, requireUser } from '../_shared/utils.ts'

const MIN_TTL = 10 * 60   // 10 min
const MAX_TTL = 90 * 60   // 1 h 30 (audios d'environ 50 min)

Deno.serve(handler(async (req) => {
  const { audio_id, device_id } = await req.json()
  if (!audio_id) throw new HttpError(400, 'audio_id manquant')
  const { client } = await requireUser(req)

  const { data, error } = await client.rpc('begin_listen', { p_audio_id: audio_id, p_device_id: String(device_id ?? '') })
  if (error) throw new HttpError(403, 'Accès refusé')

  const { path, duration } = data as { path: string; duration: number | null }
  const ttl = Math.min(MAX_TTL, Math.max(MIN_TTL, (duration ?? 0) + 15 * 60))

  const signed = await adminClient().storage.from('audio').createSignedUrl(path, ttl)
  if (signed.error) throw new HttpError(500, 'Signature impossible')

  return json({ url: signed.data.signedUrl, expires_in: ttl })
}))
