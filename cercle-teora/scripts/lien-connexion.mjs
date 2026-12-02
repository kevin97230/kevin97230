// Affiche un lien de connexion à usage unique pour un compte existant
// (pratique pour tester sans attendre l'email).
// Usage : npm run lien-connexion -- adresse@email.fr
import { createClient } from '@supabase/supabase-js'

const email = process.argv[2]
const url = process.env.VITE_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
const site = process.env.SITE_URL || 'http://localhost:5173'
if (!email || !url || !key) { console.error('Usage : npm run lien-connexion -- adresse@email.fr (avec .env rempli)'); process.exit(1) }

const db = createClient(url, key, { auth: { persistSession: false } })
const { data, error } = await db.auth.admin.generateLink({ type: 'magiclink', email, options: { redirectTo: site } })
if (error) { console.error('❌', error.message); process.exit(1) }
console.log('\nLien de connexion (usage unique, valable 1 h) :\n' + data.properties.action_link)
console.log('Code à 6 chiffres :', data.properties.email_otp, '\n')
