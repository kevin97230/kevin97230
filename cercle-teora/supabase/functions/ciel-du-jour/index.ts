// Ciel du jour : calcul des positions, puis rédaction des messages par Claude.
// Appelée par TEORA (bouton « Préparer ») ou par la tâche planifiée (en-tête x-cron-secret).
//   { day?: 'AAAA-MM-JJ' (défaut : demain, heure de Martinique),
//     etapes?: ('ciel'|'mvila'|'poesies'|'natal')[], force?: boolean }
// Les messages personnels sont traités par lots, dans la limite de temps d'une fonction :
// la réponse indique combien il en reste (rappeler la fonction jusqu'à 0).
// Appelée par la tâche planifiée, la fonction se relance d'elle-même tant qu'il reste
// des messages personnels à écrire (5 relances au plus) : chaque relance répond tout de suite
// et travaille en arrière-plan.
import { adminClient, handler, HttpError, json, requireUser } from '../_shared/utils.ts'
import {
  calc, describeSky, describeTransits, formatSources, gatherSources, MARTINIQUE, MVILA, MVILA_KEYS,
  MVILA_SCHEMA, MPINANZA, PERSONNEL_SCHEMA, POESIES_SCHEMA, redige, skyUtc, systemPoesie, systemPrompt, termsForSky, type Extrait,
} from '../_shared/kituni.ts'

const BUDGET_MS = 110_000 // marge sous la limite d'exécution des Edge Functions
const RELANCES_MAX = 5

type Runtime = { waitUntil(p: Promise<unknown>): void }
const runtime = (globalThis as unknown as { EdgeRuntime?: Runtime }).EdgeRuntime

/** Relance la fonction pour les messages personnels restants (la relance répond aussitôt) */
async function relancer(day: string, n: number, secret: string) {
  const url = `${Deno.env.get('SUPABASE_URL')}/functions/v1/ciel-du-jour`
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-cron-secret': secret },
      body: JSON.stringify({ day, etapes: ['natal'], relance: n }),
    })
    await r.body?.cancel()
  } catch (e) {
    console.error('relance impossible', e)
  }
}

function demainMartinique(): string {
  const now = new Date(Date.now() - 4 * 3600_000 + 24 * 3600_000) // UTC-4, +1 jour
  return now.toISOString().slice(0, 10)
}

type Source = { cours: string; page: number }
const keepSources = (s: Source[], pool: Extrait[]) =>
  s.filter((x) => pool.some((p) => p.cours === x.cours && p.page === x.page))

Deno.serve(handler(async (req) => {
  const started = Date.now()
  const admin = adminClient()

  // Accès : tâche planifiée (secret partagé) ou TEORA connecté
  const cronSecret = Deno.env.get('CRON_SECRET')
  const viaCron = Boolean(cronSecret) && req.headers.get('x-cron-secret') === cronSecret
  if (!viaCron) {
    const { user } = await requireUser(req)
    const { data: p } = await admin.from('profiles').select('role').eq('id', user.id).single()
    if (p?.role !== 'guide') throw new HttpError(403, 'Réservé à TEORA')
  }

  const body = await req.json().catch(() => ({}))
  const relance = viaCron && Number.isInteger(body.relance) ? Number(body.relance) : 0

  // Relance : on répond tout de suite et on écrit les messages en arrière-plan
  if (relance > 0 && runtime) {
    runtime.waitUntil(preparer(admin, body, true, Date.now(), relance).catch((e) => console.error("relance", e)))
    return json({ relance, accepte: true }, 202)
  }
  return json(await preparer(admin, body, viaCron, started, relance))
}))

async function preparer(admin: ReturnType<typeof adminClient>, body: Record<string, unknown>, viaCron: boolean, started: number, relance: number) {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(String(body.day ?? '')) ? String(body.day) : demainMartinique()
  const etapes: string[] = Array.isArray(body.etapes) && body.etapes.length ? body.etapes : ['ciel', 'mvila', 'poesies', 'natal']
  const force = body.force === true

  const { data: reglages } = await admin.from('horoscope_settings').select('*').eq('id', 1).single()
  if (viaCron && !reglages?.enabled) return { day, ignore: 'Rédaction automatique désactivée par TEORA.' }
  const system = systemPrompt({ style_examples: reglages?.style_examples ?? '', consignes: reglages?.consignes ?? '' })
  const rapport: Record<string, unknown> = { day }

  // 1. Le ciel du jour
  let sky: Record<string, unknown> | null = null
  const { data: existing } = await admin.from('daily_sky').select('sky').eq('day', day).maybeSingle()
  // force ne recalcule le ciel que si l'étape « ciel » est demandée
  if (existing && (!force || !etapes.includes('ciel'))) sky = existing.sky
  if (etapes.includes('ciel') && (!sky || force)) {
    sky = await calc('/chart', {
      utc_datetime: skyUtc(day), latitude: MARTINIQUE.latitude, longitude: MARTINIQUE.longitude, tz_name: MARTINIQUE.tz,
    })
    await admin.from('daily_sky').upsert({ day, sky, computed_at: new Date().toISOString() })
    rapport.ciel = 'calculé'
  }
  if (!sky) throw new HttpError(409, 'Le ciel de ce jour n’est pas encore calculé.')
  const cielTexte = describeSky(sky)

  // 2. Les 12 messages par Mvila
  if (etapes.includes('mvila')) {
    const { count } = await admin.from('horoscope_mvila').select('mvila', { count: 'exact', head: true }).eq('day', day).eq('status', 'publie')
    if ((count ?? 0) > 0 && !force) {
      rapport.mvila = 'déjà publiés (force: true pour réécrire)'
    } else {
      const pool = await gatherSources(admin, [...termsForSky(sky), 'Mvila', 'Mpinanza'], 10)
      const liste = MVILA_KEYS.map((k) => `- ${k} : ${MVILA[k].luvila} (${MVILA[k].signe}), ${MVILA[k].animal}, élément ${MVILA[k].element}`).join('\n')
      const out = await redige<{ messages: Array<{ mvila: string; texte: string; sources: Source[] }> }>(system, [
        `Jour : ${day}. Ciel calculé pour la Martinique à midi.`, '', cielTexte, '',
        'Écris un message pour chacun des 12 signes (champ « mvila » = la clé indiquée) :', liste, '',
        'Extraits des cours Ki-Tuni (pour agrémenter, à utiliser avec parcimonie ; seule source autorisée pour le sens Ki-Tuni) :', formatSources(pool),
      ].join('\n'), MVILA_SCHEMA)
      const status = reglages?.auto_publish_mvila ? 'publie' : 'brouillon'
      const rows = out.messages.filter((m) => MVILA_KEYS.includes(m.mvila)).map((m) => ({
        day, mvila: m.mvila, body: m.texte.trim(), sources: keepSources(m.sources, pool), status,
        generated_at: new Date().toISOString(), published_at: status === 'publie' ? new Date().toISOString() : null,
      }))
      await admin.from('horoscope_mvila').upsert(rows)
      rapport.mvila = `${rows.length} message(s), ${status === 'publie' ? 'publiés' : 'à relire'}`
    }
  }

  // 3. Les poésies du matin et du soir
  if (etapes.includes('poesies') && (reglages?.poesies_enabled ?? true)) {
    const { data: deja } = await admin.from('contents').select('id, generated_slot, published').eq('generated_day', day)
    if ((deja ?? []).some((c) => c.published) && !force) {
      rapport.poesies = 'déjà publiées (force: true pour réécrire)'
    } else {
      // Poèmes déjà choisis ces 120 derniers jours, pour ne pas se répéter
      const { data: recents } = await admin.from('contents').select('title').not('generated_day', 'is', null)
        .gte('generated_day', new Date(Date.parse(day) - 120 * 86400_000).toISOString().slice(0, 10)).neq('generated_day', day)
      type Poeme = { auteur: string; titre: string; recueil: string; extrait: boolean; texte: string; lien: string }
      const out = await redige<{ matin: Poeme; soir: Poeme }>(
        systemPoesie({ style_examples: '', consignes: reglages?.consignes ?? '' }), [
          `Jour : ${day}. Ciel calculé pour la Martinique à midi.`, '', cielTexte, '',
          'Choisis le poème du matin et le poème du soir de ce jour.', '',
          'Déjà choisis (à ne pas reprendre) :', (recents ?? []).map((r) => `- ${r.title}`).join('\n') || '(aucun)',
        ].join('\n'), POESIES_SCHEMA)
      const published = Boolean(reglages?.auto_publish_poesies)
      for (const slot of ['matin', 'soir'] as const) {
        const p = out[slot]
        const credit = `— ${p.auteur.trim()}, « ${p.titre.trim()} »${p.recueil.trim() ? `, ${p.recueil.trim()}` : ''}${p.extrait ? ' (extrait)' : ''}`
        const body = `${p.texte.trim()}\n\n${credit}\n\n${p.lien.trim()}`
        const row = { kind: 'poesie', title: `${p.titre.trim()} · ${p.auteur.trim()}`, body, in_library: false, published, generated_day: day, generated_slot: slot }
        const ex = (deja ?? []).find((c) => c.generated_slot === slot)
        const { error } = ex
          ? await admin.from('contents').update(row).eq('id', ex.id)
          : await admin.from('contents').insert(row)
        if (error) throw new HttpError(500, error.message)
      }
      rapport.poesies = `2 poèmes, ${published ? 'publiés' : 'à relire'}`
    }
  }

  // 4. Les messages personnels (thème natal × ciel du jour)
  if (etapes.includes('natal')) {
    const { data: membres } = await admin.from('profiles')
      .select('id, tutoiement, role, status, access_ends_at, consent_at, natal_charts(chart), birth_data(utc_datetime, latitude, longitude, tz_name, birth_time)')
      .eq('ciel_mode', 'natal')
    const { data: faits } = await admin.from('horoscope_personnel').select('user_id').eq('day', day)
    const dejaFaits = new Set((faits ?? []).map((f) => f.user_id))
    const aFaire = (membres ?? []).filter((m) => {
      const actif = m.role === 'guide' || (m.status === 'active' && m.consent_at && (!m.access_ends_at || m.access_ends_at >= day))
      const nc = Array.isArray(m.natal_charts) ? m.natal_charts[0] : m.natal_charts
      const bd = Array.isArray(m.birth_data) ? m.birth_data[0] : m.birth_data
      return actif && nc && bd?.utc_datetime && (force || !dejaFaits.has(m.id))
    })
    let faitsIci = 0
    const erreurs: string[] = []
    for (const m of aFaire) {
      if (Date.now() - started > BUDGET_MS) break
      try {
        const nc = (Array.isArray(m.natal_charts) ? m.natal_charts[0] : m.natal_charts) as { chart: Record<string, unknown> }
        const bd = (Array.isArray(m.birth_data) ? m.birth_data[0] : m.birth_data) as { utc_datetime: string; latitude: number; longitude: number; tz_name: string | null; birth_time: string | null }
        const tr = await calc('/transits', {
          natal: { utc_datetime: bd.utc_datetime, latitude: bd.latitude, longitude: bd.longitude, tz_name: bd.tz_name, angles_reliable: Boolean(bd.birth_time) },
          at_utc: skyUtc(day),
        })
        const t = describeTransits(tr, nc.chart)
        const ids = new Set<string>()
        for (const a of t.list as Array<{ a: string; b: string }>) { ids.add(a.a); ids.add(a.b) }
        const sun = ((nc.chart.bodies as Array<{ id: string; sign: string }>) ?? []).find((b) => b.id === 'sun')
        const terms = [...[...ids].map((i) => MPINANZA[i]).filter(Boolean), ...(sun ? [MVILA[sun.sign]?.luvila] : []), 'transit']
        const pool = await gatherSources(admin, terms as string[], 8)
        const out = await redige<{ texte: string; sources: Source[] }>(system, [
          `Jour : ${day}. Message personnel pour un membre du cercle (${m.tutoiement ? 'tutoiement' : 'vouvoiement : écris au « vous »'}).`,
          'N’écris jamais de nom. Parle des transits du jour sur son thème, avec douceur.', '',
          'Ciel du jour (Martinique, midi) :', cielTexte, '', t.text, '',
          'Extraits des cours Ki-Tuni (pour agrémenter, à utiliser avec parcimonie ; seule source autorisée pour le sens Ki-Tuni) :', formatSources(pool),
        ].join('\n'), PERSONNEL_SCHEMA)
        const status = reglages?.auto_publish_natal ? 'publie' : 'brouillon'
        await admin.from('horoscope_personnel').upsert({
          user_id: m.id, day, body: out.texte.trim(), sources: keepSources(out.sources, pool), transits: t.list, status,
          generated_at: new Date().toISOString(), published_at: status === 'publie' ? new Date().toISOString() : null,
        })
        faitsIci++
      } catch (e) {
        erreurs.push(e instanceof Error ? e.message : 'erreur')
        if (e instanceof HttpError && e.status === 503) break // clé ou moteur absent : inutile d'insister
      }
    }
    const restants = Math.max(0, aFaire.length - faitsIci - erreurs.length)
    rapport.natal = { traites: faitsIci, restants, erreurs }
    // Tâche planifiée : s'il en reste, la fonction se relance (seulement si ce passage a avancé)
    const secret = Deno.env.get('CRON_SECRET')
    if (viaCron && secret && restants > 0 && faitsIci > 0 && relance < RELANCES_MAX) {
      await relancer(day, relance + 1, secret)
      rapport.relance = relance + 1
    }
  }

  return rapport
}
