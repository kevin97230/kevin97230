// Invitation d'un membre par le guide (email avec lien magique).
// Le compte n'existe qu'après invitation : les inscriptions libres sont fermées.
import { createClient } from 'jsr:@supabase/supabase-js@2'
import { adminClient, handler, HttpError, json, requireUser } from '../_shared/utils.ts'

const ACCESS_TYPES = ['cycle_3_mois', 'abonnement', 'offert']

Deno.serve(handler(async (req) => {
  const { client, user } = await requireUser(req)
  const { data: isGuide } = await client.rpc('is_guide')
  if (!isGuide) throw new HttpError(403, 'Réservé à TEORA')

  const body = await req.json()
  const email = String(body.email ?? '').trim().toLowerCase()
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, 'Email invalide')
  const redirectTo = typeof body.redirect_to === 'string' ? body.redirect_to : undefined

  // Renvoi : simple email de connexion (lien + code)
  if (body.resend) {
    // Une adresse invitée mais jamais confirmée ne peut pas recevoir de code : on la confirme d'abord
    const { data: pid } = await adminClient().from('profiles').select('id').eq('email', email).maybeSingle()
    if (pid?.id) await adminClient().auth.admin.updateUserById(pid.id, { email_confirm: true })
    const anon = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { auth: { persistSession: false } })
    const { error } = await anon.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: redirectTo } })
    if (error) throw new HttpError(400, error.message)
    return json({ ok: true })
  }

  const accessType = ACCESS_TYPES.includes(body.access_type) ? body.access_type : 'offert'
  const endsAt = body.access_ends_at && /^\d{4}-\d{2}-\d{2}$/.test(body.access_ends_at) ? body.access_ends_at : null
  const displayName = String(body.display_name ?? '').slice(0, 80)

  const admin = adminClient()
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, { data: { display_name: displayName }, redirectTo })
  if (error) {
    if (/already/i.test(error.message)) throw new HttpError(409, 'Cette adresse fait déjà partie du cercle.')
    throw new HttpError(400, error.message)
  }

  const uid = data.user.id
  // Confirme l'adresse tout de suite : le membre peut se connecter par code
  // depuis l'appli, même s'il n'ouvre pas le lien de l'email d'invitation.
  await admin.auth.admin.updateUserById(uid, { email_confirm: true })
  await admin.from('profiles').update({
    display_name: displayName, access_type: accessType, access_ends_at: endsAt, status: 'invited', role: 'member',
  }).eq('id', uid)
  await admin.from('access_periods').insert({ user_id: uid, access_type: accessType, ends_on: endsAt, source: 'manuel', created_by: user.id })

  return json({ ok: true, user_id: uid })
}))
