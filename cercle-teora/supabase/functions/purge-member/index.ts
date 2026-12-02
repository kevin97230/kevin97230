// Suppression définitive d'un membre par le guide (politique de conservation
// de 3 ans, ou demande du membre) : vocaux puis compte (cascade sur le reste).
import { adminClient, handler, HttpError, json, requireUser } from '../_shared/utils.ts'

Deno.serve(handler(async (req) => {
  const { client } = await requireUser(req)
  const { data: isGuide } = await client.rpc('is_guide')
  if (!isGuide) throw new HttpError(403, 'Réservé au guide')

  const { member_id } = await req.json()
  if (!member_id) throw new HttpError(400, 'member_id manquant')

  const admin = adminClient()
  const { data: p } = await admin.from('profiles').select('role').eq('id', member_id).single()
  if (!p) throw new HttpError(404, 'Membre introuvable')
  if (p.role === 'guide') throw new HttpError(400, 'Impossible de supprimer un compte guide')

  for (;;) {
    const { data: files } = await admin.storage.from('voice').list(member_id, { limit: 100 })
    if (!files || files.length === 0) break
    await admin.storage.from('voice').remove(files.map((f) => `${member_id}/${f.name}`))
    if (files.length < 100) break
  }
  const { error } = await admin.auth.admin.deleteUser(member_id)
  if (error) throw new HttpError(500, 'Suppression impossible')
  return json({ ok: true })
}))
