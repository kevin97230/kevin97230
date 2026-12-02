// RGPD — suppression définitive du compte du membre :
// vocaux (stockage), puis compte Auth (tout le reste suit en cascade).
import { adminClient, handler, HttpError, json, requireUser } from '../_shared/utils.ts'

Deno.serve(handler(async (req) => {
  const { user } = await requireUser(req)
  const admin = adminClient()

  const { data: p } = await admin.from('profiles').select('role').eq('id', user.id).single()
  if (p?.role === 'guide') throw new HttpError(400, 'Le compte du guide ne se supprime pas depuis l’appli.')

  // Vocaux du fil (ceux du membre et les réponses du guide)
  for (;;) {
    const { data: files } = await admin.storage.from('voice').list(user.id, { limit: 100 })
    if (!files || files.length === 0) break
    await admin.storage.from('voice').remove(files.map((f) => `${user.id}/${f.name}`))
    if (files.length < 100) break
  }

  const { error } = await admin.auth.admin.deleteUser(user.id)
  if (error) throw new HttpError(500, 'Suppression impossible')
  return json({ ok: true })
}))
