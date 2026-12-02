// Données de démonstration : 2 poésies, 1 rituel du soir fictif (avec un audio
// généré), un programme de 14 jours, le guide et 2 membres de test.
// Usage : npm run seed   (lit le fichier .env)
import { createClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) { console.error('❌ Renseigne VITE_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY dans .env'); process.exit(1) }
const db = createClient(url, key, { auth: { persistSession: false } })

const GUIDE = process.env.GUIDE_EMAIL || 'guide@exemple.fr'
const M1 = process.env.MEMBRE1_EMAIL || 'membre1@exemple.fr'
const M2 = process.env.MEMBRE2_EMAIL || 'membre2@exemple.fr'

const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Martinique' }).format(new Date())
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }

function check(res, what) {
  if (res.error) { console.error(`❌ ${what} :`, res.error.message); process.exit(1) }
  return res.data
}

async function ensureUser(email, displayName) {
  const list = check(await db.auth.admin.listUsers({ perPage: 1000 }), 'liste des comptes')
  const found = list.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())
  if (found) return found.id
  const created = check(await db.auth.admin.createUser({ email, email_confirm: true, user_metadata: { display_name: displayName } }), `création ${email}`)
  return created.user.id
}

/** Un son doux de 2 minutes (WAV mono 16 kHz), pour tester le lecteur sans vrai enregistrement */
function makeDemoWav(seconds = 120, rate = 16000) {
  const n = seconds * rate
  const buf = Buffer.alloc(44 + n * 2)
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8)
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22)
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34)
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40)
  for (let i = 0; i < n; i++) {
    const t = i / rate
    const breath = 0.55 + 0.45 * Math.sin(2 * Math.PI * t / 10)          // respiration lente (10 s)
    const fade = Math.min(1, t / 4, (seconds - t) / 6)
    const s = 0.5 * Math.sin(2 * Math.PI * 174 * t) + 0.3 * Math.sin(2 * Math.PI * 261 * t) + 0.15 * Math.sin(2 * Math.PI * 348 * t)
    buf.writeInt16LE(Math.round(s * breath * fade * 0.25 * 32767), 44 + i * 2)
  }
  return buf
}

console.log('🌿 Comptes…')
const guideId = await ensureUser(GUIDE, 'Le guide')
check(await db.from('profiles').update({ role: 'guide', status: 'active', access_type: 'offert', access_ends_at: null, consent_at: new Date().toISOString(), consent_version: 'seed' }).eq('id', guideId), 'profil guide')
const m1 = await ensureUser(M1, 'Membre test 1')
check(await db.from('profiles').update({ display_name: 'Membre test 1', access_type: 'cycle_3_mois', access_ends_at: addDays(today, 90) }).eq('id', m1), 'profil membre 1')
const m2 = await ensureUser(M2, 'Membre test 2')
check(await db.from('profiles').update({ display_name: 'Membre test 2', access_type: 'offert', access_ends_at: null }).eq('id', m2), 'profil membre 2')
for (const [uid, type, end] of [[m1, 'cycle_3_mois', addDays(today, 90)], [m2, 'offert', null]]) {
  const exists = await db.from('access_periods').select('id').eq('user_id', uid).limit(1)
  if (!exists.data?.length) check(await db.from('access_periods').insert({ user_id: uid, access_type: type, ends_on: end, source: 'manuel', created_by: guideId }), 'période d’accès')
}

console.log('🌿 Thèmes…')
const themeNames = ['Dormir en paix', 'Fermer les portes', 'Accepter l’autre', 'Voir le bon']
check(await db.from('themes').upsert(themeNames.map((name, position) => ({ name, position })), { onConflict: 'name' }), 'thèmes')
const themes = Object.fromEntries(check(await db.from('themes').select('id,name'), 'thèmes').map((t) => [t.name, t.id]))

console.log('🌿 Audio de démonstration…')
const audioPath = 'rituel/demo-fermer-ma-journee.wav'
const up = await db.storage.from('audio').upload(audioPath, makeDemoWav(), { contentType: 'audio/wav', upsert: true })
if (up.error) { console.error('❌ envoi audio :', up.error.message); process.exit(1) }
check(await db.from('audio_assets').upsert({ storage_path: audioPath, title: 'Fermer ma journée (démo)', duration_seconds: 120, mime_type: 'audio/wav' }, { onConflict: 'storage_path' }), 'audio')
const audioId = check(await db.from('audio_assets').select('id').eq('storage_path', audioPath).single(), 'audio').id

console.log('🌿 Contenus…')
async function upsertContent(row) {
  const existing = await db.from('contents').select('id').eq('title', row.title).maybeSingle()
  if (existing.data) { check(await db.from('contents').update(row).eq('id', existing.data.id), row.title); return existing.data.id }
  return check(await db.from('contents').insert(row).select('id').single(), row.title).id
}

const poeme1 = await upsertContent({
  kind: 'poesie', title: 'L’aube tranquille', theme_id: themes['Voir le bon'], in_library: true, published: true,
  body: `Le jour se lève sans rien me demander,
il pose sa lumière sur la table
comme on pose une main sur une épaule.

Je n’ai rien à prouver ce matin.
Je respire, et c’est déjà un chemin.

Ce qui fut lourd hier
a laissé une trace de sel,
et le sel, aussi, garde la mémoire de la mer.

Je choisis de voir
ce qui pousse entre les pierres.`,
})

const poeme2 = await upsertContent({
  kind: 'poesie', title: 'Ce que l’autre m’apprend', theme_id: themes['Accepter l’autre'], in_library: true, published: true,
  body: `L’autre ne marche pas à mon pas,
il porte une autre saison dans les yeux.

Sa différence n’est pas une porte fermée,
c’est une fenêtre sur un pays
que je n’aurais pas su nommer seul.

Aujourd’hui, je l’écoute
sans préparer ma réponse.

Et dans le silence entre nos mots,
quelque chose de nous deux
apprend à se tenir debout.`,
})

const rituel = await upsertContent({
  kind: 'rituel', title: 'Fermer ma journée', theme_id: themes['Dormir en paix'], in_library: true, published: true, audio_id: audioId,
  body: `Rituel du soir (version de démonstration — l’audio est un son d’ambiance).

1. Fermer la journée : je repasse doucement ma journée, sans juger. Je remercie pour une chose.
2. Fermer les portes : j’imagine chaque porte de ma maison intérieure qui se referme, calmement, l’une après l’autre.
3. M’endormir : je laisse ma respiration ralentir. Je n’ai plus rien à faire ce soir.`,
})

console.log('🌿 Programme des 14 prochains jours…')
const questions = [
  'Qu’est-ce qui, hier, m’a fait du bien sans que je le remarque ?',
  'Quelle différence chez un proche pourrais-je accueillir aujourd’hui ?',
  'Quel petit bien puis-je voir dans une situation difficile ?',
  'De quoi ai-je besoin pour me sentir en paix ce soir ?',
  'Qui m’a appris quelque chose sans le vouloir ?',
  'Quelle porte ai-je envie de fermer aujourd’hui ?',
  'Qu’est-ce que je peux laisser partir, juste pour aujourd’hui ?',
]
const schedule = Array.from({ length: 15 }, (_, i) => ({
  day: addDays(today, i - 1),
  morning_content_id: i % 2 === 0 ? poeme1 : poeme2,
  question: questions[i % questions.length],
  evening_content_id: rituel,
}))
check(await db.from('daily_schedule').upsert(schedule, { onConflict: 'day' }), 'programme')

console.log('🌿 Le Cercle…')
const hasPost = await db.from('posts').select('id').eq('author_id', guideId).limit(1)
if (!hasPost.data?.length) {
  check(await db.from('posts').insert([
    { author_id: guideId, kind: 'publication', status: 'publie', title: 'Bienvenue dans le cercle', published_at: new Date().toISOString(),
      body: 'Ce cercle est un espace calme. Chaque matin, une poésie et une question. Chaque soir, un rituel pour fermer la journée.\nPrends ton temps. Ici, rien ne se casse si tu manques un jour.' },
    { author_id: guideId, kind: 'seance_live', status: 'publie', title: 'Séance collective (démo)', published_at: new Date().toISOString(),
      body: 'Une séance en direct pour pratiquer ensemble.', live_url: 'https://exemple.org/seance-demo',
      live_at: new Date(Date.now() + 3 * 86400_000).toISOString() },
  ]), 'publications')
}

console.log(`
✅ Données de démonstration prêtes.
   Guide     : ${GUIDE}
   Membre 1  : ${M1} (cycle de 3 mois)
   Membre 2  : ${M2} (offert)
   Pour obtenir un lien de connexion sans email : npm run lien-connexion -- ${M1}
`)
