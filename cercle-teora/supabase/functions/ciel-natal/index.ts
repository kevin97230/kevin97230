// Données de naissance du membre (modèle « natal ») et calcul de son thème.
//   { action: 'lieux', query }                         → lieux possibles (géocodage)
//   { action: 'enregistrer', date, heure|null, lieu, consentement: true }
//        → fuseau historique, enregistrement, calcul du thème natal
import { adminClient, handler, HttpError, json, requireUser } from '../_shared/utils.ts'
import { calc, MARTINIQUE } from '../_shared/kituni.ts'

type Lieu = { label: string; latitude: number; longitude: number }

Deno.serve(handler(async (req) => {
  const { user, client } = await requireUser(req)
  // Réservé aux membres dont l'accès est actif (et à TEORA)
  const { data: actif } = await client.rpc('has_access')
  if (!actif) throw new HttpError(403, 'Ton accès au cercle n’est pas actif.')
  const body = await req.json().catch(() => ({}))
  const admin = adminClient()

  if (body.action === 'lieux') {
    const query = String(body.query ?? '').trim()
    if (query.length < 2) throw new HttpError(400, 'Indique une ville.')
    const res = await calc<{ candidates?: Lieu[] }>('/geocode', { query, limit: 5 })
    return json({ lieux: (res.candidates ?? []).map((r) => ({ label: r.label, latitude: r.latitude, longitude: r.longitude })) })
  }

  if (body.action !== 'enregistrer') throw new HttpError(400, 'Action inconnue.')
  if (body.consentement !== true) throw new HttpError(400, 'Ton accord est nécessaire pour enregistrer ces données.')

  const date = String(body.date ?? '')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, 'Date de naissance invalide.')
  const heure = body.heure ? String(body.heure) : null
  if (heure && !/^\d{2}:\d{2}$/.test(heure)) throw new HttpError(400, 'Heure de naissance invalide.')
  const lieu = body.lieu as Lieu | undefined
  if (!lieu || typeof lieu.latitude !== 'number' || typeof lieu.longitude !== 'number' || !lieu.label) {
    throw new HttpError(400, 'Choisis ton lieu de naissance dans la liste.')
  }

  // Heure inconnue : midi local, angles (ascendant, maisons) non fiables
  const local = `${date}T${heure ?? '12:00'}:00`
  let tz = await calc<{ status: string; utc_datetime: string | null; tz_name: string }>('/timezone', {
    local_datetime: local, latitude: lieu.latitude, longitude: lieu.longitude,
  })
  if (tz.status !== 'ok') {
    // Heure ambiguë (changement d'heure) : première occurrence, signalée au membre
    tz = await calc('/timezone', { local_datetime: local, latitude: lieu.latitude, longitude: lieu.longitude, fold: 0 })
  }
  if (!tz.utc_datetime) throw new HttpError(400, 'Cette heure n’a pas existé à cet endroit (changement d’heure). Vérifie l’heure de naissance.')

  const { error: e1 } = await admin.from('birth_data').upsert({
    user_id: user.id, birth_date: date, birth_time: heure, place_label: lieu.label,
    latitude: lieu.latitude, longitude: lieu.longitude, tz_name: tz.tz_name, utc_datetime: tz.utc_datetime,
    consent_at: new Date().toISOString(),
  })
  if (e1) throw new HttpError(500, 'Enregistrement impossible.')

  const chart = await calc('/chart', {
    utc_datetime: tz.utc_datetime, latitude: lieu.latitude, longitude: lieu.longitude,
    tz_name: tz.tz_name ?? MARTINIQUE.tz, angles_reliable: Boolean(heure),
  })
  await admin.from('natal_charts').upsert({ user_id: user.id, chart, computed_at: new Date().toISOString() })
  await admin.from('profiles').update({ ciel_mode: 'natal' }).eq('id', user.id)

  const sun = (chart as { bodies?: Array<{ id: string; sign: string }> }).bodies?.find((b) => b.id === 'sun')
  // Le Mvila solaire sert de repli les jours sans message personnel
  if (sun) await admin.from('profiles').update({ mvila: sun.sign }).eq('id', user.id).is('mvila', null)

  return json({ ok: true, heure_connue: Boolean(heure), mvila_solaire: sun?.sign ?? null })
}))
