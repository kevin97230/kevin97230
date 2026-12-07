import { useCallback, useEffect, useState } from 'react'
import { callFunction, supabase } from '../../lib/supabase'
import { MPINANZA, MVILA, MVILA_KEYS } from '../../lib/kituni'
import { ErrorText, Page, Spinner } from '../../components/ui'
import { addDays, formatDay, todayISO } from '../../lib/dates'
import { TIMEZONE } from '../../config'

type Source = { cours: string; page: number }
type MsgMvila = { day: string; mvila: string; body: string; sources: Source[]; status: 'brouillon' | 'publie' }
type MsgPerso = { user_id: string; day: string; body: string; sources: Source[]; status: 'brouillon' | 'publie'; profiles: { display_name: string; email: string } | null }
type Poeme = { id: string; title: string; body: string; published: boolean; generated_slot: 'matin' | 'soir' }
type Reglages = { enabled: boolean; auto_publish_mvila: boolean; auto_publish_natal: boolean; poesies_enabled: boolean; auto_publish_poesies: boolean; style_examples: string; consignes: string }
type Body = { id: string; sign: string; pos_in_sign_dm: string; retrograde?: boolean }

/** Jour proposé par défaut : le lendemain, sauf en pleine nuit (avant 6 h) où l'on prépare encore la journée qui commence */
function jourParDefaut(): string {
  const heure = Number(new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, hour: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).find((x) => x.type === 'hour')?.value ?? 12)
  return heure < 6 ? todayISO() : addDays(todayISO(), 1)
}

async function messageErreur(e: unknown): Promise<string> {
  const ctx = (e as { context?: Response }).context
  const msg = ctx ? (await ctx.json().catch(() => ({}))).error : null
  return msg ?? 'L’opération n’a pas fonctionné.'
}

/** Ciel du jour : préparer, relire et publier les messages */
export default function GuideCiel() {
  const [day, setDay] = useState(jourParDefaut())
  const [reglages, setReglages] = useState<Reglages | null>(null)
  const [sky, setSky] = useState<{ bodies?: Body[] } | null>(null)
  const [mvila, setMvila] = useState<MsgMvila[]>([])
  const [perso, setPerso] = useState<MsgPerso[]>([])
  const [nbNatal, setNbNatal] = useState(0)
  const [poemes, setPoemes] = useState<Poeme[]>([])
  const [busy, setBusy] = useState('')
  const [info, setInfo] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const [r, s, m, p, n, po] = await Promise.all([
      supabase.from('horoscope_settings').select('*').eq('id', 1).single(),
      supabase.from('daily_sky').select('sky').eq('day', day).maybeSingle(),
      supabase.from('horoscope_mvila').select('*').eq('day', day),
      supabase.from('horoscope_personnel').select('user_id,day,body,sources,status,profiles(display_name,email)').eq('day', day),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('ciel_mode', 'natal'),
      supabase.from('contents').select('id,title,body,published,generated_slot').eq('generated_day', day),
    ])
    setReglages((r.data as Reglages) ?? null)
    setSky((s.data?.sky as { bodies?: Body[] }) ?? null)
    setMvila(((m.data as MsgMvila[]) ?? []).sort((a, b) => MVILA_KEYS.indexOf(a.mvila) - MVILA_KEYS.indexOf(b.mvila)))
    setPerso((p.data as unknown as MsgPerso[]) ?? [])
    setNbNatal(n.count ?? 0)
    setPoemes(((po.data as Poeme[]) ?? []).sort((a, b) => a.generated_slot.localeCompare(b.generated_slot)))
  }, [day])
  useEffect(() => { void load() }, [load])

  const preparer = async (etapes: string[], force = false) => {
    setBusy(etapes.join('+')); setError(''); setInfo('')
    try {
      let r = await callFunction<{ natal?: { traites: number; restants: number; erreurs: string[] }; mvila?: string; ciel?: string; poesies?: string }>('ciel-du-jour', { day, etapes, force })
      // Messages personnels : par lots, jusqu'à ce qu'il n'en reste plus
      let tours = 0
      while (r.natal && r.natal.restants > 0 && r.natal.erreurs.length === 0 && tours < 20) {
        setInfo(`Messages personnels : encore ${r.natal.restants}…`)
        r = await callFunction('ciel-du-jour', { day, etapes: ['natal'] })
        tours++
      }
      const parts = [r.ciel && `ciel ${r.ciel}`, r.mvila && `Mvila : ${r.mvila}`, r.poesies && `poésies : ${r.poesies}`, r.natal && `personnels : ${r.natal.traites} écrit(s)`].filter(Boolean)
      setInfo(parts.join(' · ') || 'Fait.')
      if (r.natal?.erreurs.length) setError(r.natal.erreurs[0])
    } catch (e) { setError(await messageErreur(e)) }
    setBusy(''); await load()
  }

  const saveReglages = async (patch: Partial<Reglages>) => {
    const next = { ...reglages!, ...patch }
    setReglages(next)
    await supabase.from('horoscope_settings').update(patch).eq('id', 1)
  }

  const publierTout = async () => {
    const now = new Date().toISOString()
    await supabase.from('horoscope_mvila').update({ status: 'publie', published_at: now }).eq('day', day).eq('status', 'brouillon')
    await supabase.from('horoscope_personnel').update({ status: 'publie', published_at: now }).eq('day', day).eq('status', 'brouillon')
    await supabase.from('contents').update({ published: true }).eq('generated_day', day).eq('published', false)
    await load()
  }

  if (!reglages) return <Spinner />
  const brouillons = mvila.filter((m) => m.status === 'brouillon').length + perso.filter((m) => m.status === 'brouillon').length + poemes.filter((p) => !p.published).length

  return (
    <Page back="/guide" title="Ciel du jour" eyebrow="Horoscope Ki-Tuni">
      <section className="card space-y-3">
        <label className="block text-sm">Jour
          <input className="input mt-1" type="date" value={day} onChange={(e) => setDay(e.target.value)} />
        </label>
        <div className="flex gap-2">
          <button type="button" className={day === todayISO() ? 'btn-primary !px-3 !py-1.5 !text-xs' : 'btn-soft !px-3 !py-1.5 !text-xs'} onClick={() => setDay(todayISO())}>Aujourd’hui</button>
          <button type="button" className={day === addDays(todayISO(), 1) ? 'btn-primary !px-3 !py-1.5 !text-xs' : 'btn-soft !px-3 !py-1.5 !text-xs'} onClick={() => setDay(addDays(todayISO(), 1))}>Demain</button>
        </div>
        <p className="rounded-2xl bg-or-100/60 px-4 py-2 text-sm text-eau-900 dark:bg-nuit-800 dark:text-or-100">
          Ce que tu prépares ici paraît le <strong>{formatDay(day)}</strong>
          {day === todayISO() ? ' (aujourd’hui)' : day === addDays(todayISO(), 1) ? ' (demain)' : ''}.
        </p>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" disabled={!!busy} onClick={() => preparer(['ciel', 'mvila', 'poesies', 'natal'])}>
            {busy ? 'Préparation… (jusqu’à quelques minutes)' : 'Préparer ce jour'}
          </button>
          {mvila.length > 0 && <button className="btn-ghost" disabled={!!busy} onClick={() => preparer(['mvila'], true)}>Réécrire les 12 Mvila</button>}
          {poemes.length > 0 && <button className="btn-ghost" disabled={!!busy} onClick={() => preparer(['poesies'], true)}>Choisir d’autres poèmes</button>}
          {brouillons > 0 && <button className="btn-soft" onClick={publierTout}>Tout publier ({brouillons})</button>}
        </div>
        {info && <p className="text-sm opacity-80">{info}</p>}
        <ErrorText>{error}</ErrorText>
        <p className="text-xs opacity-60">{nbNatal} membre(s) ont choisi le thème natal. Les messages s’affichent le jour venu, une fois publiés.</p>
      </section>

      {sky?.bodies && (
        <section className="card">
          <p className="eyebrow mb-2">Le ciel (Martinique, midi)</p>
          <ul className="space-y-0.5 text-sm">
            {sky.bodies.map((b) => (
              <li key={b.id}>{MPINANZA[b.id] ?? b.id} · {b.pos_in_sign_dm} {MVILA[b.sign]?.luvila} ({MVILA[b.sign]?.signe}){b.retrograde ? ' · rétrograde' : ''}</li>
            ))}
          </ul>
        </section>
      )}

      {poemes.length > 0 && <p className="eyebrow">Poésies du jour</p>}
      {poemes.map((p) => <PoemeEditable key={p.id} p={p} onSave={(patch) => supabase.from('contents').update(patch).eq('id', p.id).then(load)} />)}

      {mvila.length > 0 && <p className="eyebrow">Les 12 Mvila</p>}
      {mvila.map((m) => <MessageEditable key={m.mvila} titre={`${MVILA[m.mvila].luvila} · ${MVILA[m.mvila].signe}`} msg={m}
        onSave={(patch) => supabase.from('horoscope_mvila').update(patch).eq('day', m.day).eq('mvila', m.mvila).then(load)} />)}

      {perso.length > 0 && <p className="eyebrow">Messages personnels</p>}
      {perso.map((m) => <MessageEditable key={m.user_id} titre={m.profiles?.display_name || m.profiles?.email || 'Membre'} msg={m}
        onSave={(patch) => supabase.from('horoscope_personnel').update(patch).eq('day', m.day).eq('user_id', m.user_id).then(load)} />)}

      <section className="card space-y-3">
        <p className="eyebrow">Réglages</p>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={reglages.enabled} onChange={(e) => saveReglages({ enabled: e.target.checked })} />
          <span>Préparer automatiquement chaque soir le ciel du lendemain</span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={reglages.auto_publish_mvila} onChange={(e) => saveReglages({ auto_publish_mvila: e.target.checked })} />
          <span>Publier les 12 messages Mvila sans relecture</span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={reglages.auto_publish_natal} onChange={(e) => saveReglages({ auto_publish_natal: e.target.checked })} />
          <span>Publier les messages personnels sans relecture</span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={reglages.poesies_enabled} onChange={(e) => saveReglages({ poesies_enabled: e.target.checked })} />
          <span>Choisir chaque jour un poème d’auteur pour le matin et un pour le soir, en lien avec le ciel (domaine public ; ils s’affichent en plus du programme, dans Matin et Soir)</span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={reglages.auto_publish_poesies} onChange={(e) => saveReglages({ auto_publish_poesies: e.target.checked })} />
          <span>Publier les poèmes sans relecture (déconseillé : vérifie le texte d’abord)</span>
        </label>
        <ZoneTexte label="Exemples de messages écrits par TEORA (Claude imite le ton et la longueur)" value={reglages.style_examples}
          onSave={(t) => saveReglages({ style_examples: t })} />
        <ZoneTexte label="Consignes supplémentaires pour Claude" value={reglages.consignes} onSave={(t) => saveReglages({ consignes: t })} />
        <p className="text-xs opacity-60">Claude n’utilise que tes cours Ki-Tuni et cite ses sources. Aucun nom de membre ne lui est transmis.</p>
      </section>
    </Page>
  )
}

function MessageEditable({ titre, msg, onSave }: {
  titre: string
  msg: { body: string; sources: Source[]; status: 'brouillon' | 'publie' }
  onSave: (patch: Record<string, unknown>) => unknown
}) {
  const [body, setBody] = useState(msg.body)
  useEffect(() => setBody(msg.body), [msg.body])
  const publie = msg.status === 'publie'
  return (
    <article className="card space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="font-poesie text-lg">{titre}</p>
        <span className={`rounded-full px-2 py-0.5 text-xs ${publie ? 'bg-eau-100 text-eau-800 dark:bg-nuit-800 dark:text-eau-100' : 'bg-amber-100 text-amber-900'}`}>{publie ? 'publié' : 'à relire'}</span>
      </div>
      <textarea className="input min-h-[120px] resize-y text-sm" value={body} onChange={(e) => setBody(e.target.value)} />
      {msg.sources.length > 0 && <p className="text-xs opacity-60">Sources : {msg.sources.map((s) => `${s.cours}, p. ${s.page}`).join(' · ')}</p>}
      <div className="flex gap-2">
        {body !== msg.body && <button className="btn-soft" onClick={() => onSave({ body })}>Enregistrer</button>}
        <button className="btn-ghost" onClick={() => onSave(publie
          ? { status: 'brouillon', published_at: null }
          : { body, status: 'publie', published_at: new Date().toISOString() })}>
          {publie ? 'Retirer' : 'Publier'}
        </button>
      </div>
    </article>
  )
}

function PoemeEditable({ p, onSave }: { p: Poeme; onSave: (patch: Record<string, unknown>) => unknown }) {
  const [title, setTitle] = useState(p.title)
  const [body, setBody] = useState(p.body)
  useEffect(() => { setTitle(p.title); setBody(p.body) }, [p.title, p.body])
  const modifie = title !== p.title || body !== p.body
  return (
    <article className="card space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm opacity-60">{p.generated_slot === 'matin' ? 'Au réveil' : 'Pour entrer dans la nuit'}</p>
        <span className={`rounded-full px-2 py-0.5 text-xs ${p.published ? 'bg-eau-100 text-eau-800 dark:bg-nuit-800 dark:text-eau-100' : 'bg-amber-100 text-amber-900'}`}>{p.published ? 'publiée' : 'à relire'}</span>
      </div>
      <input className="input font-poesie text-lg" value={title} onChange={(e) => setTitle(e.target.value)} />
      <textarea className="input min-h-[200px] resize-y text-sm" value={body} onChange={(e) => setBody(e.target.value)} />
      <div className="flex gap-2">
        {modifie && <button className="btn-soft" onClick={() => onSave({ title, body })}>Enregistrer</button>}
        <button className="btn-ghost" onClick={() => onSave(p.published ? { published: false } : { title, body, published: true })}>{p.published ? 'Retirer' : 'Publier'}</button>
      </div>
    </article>
  )
}

function ZoneTexte({ label, value, onSave }: { label: string; value: string; onSave: (t: string) => unknown }) {
  const [t, setT] = useState(value)
  return (
    <label className="block text-sm">{label}
      <textarea className="input mt-1 min-h-[100px] resize-y" value={t} onChange={(e) => setT(e.target.value)} />
      {t !== value && <button className="btn-soft mt-2" onClick={() => onSave(t)}>Enregistrer</button>}
    </label>
  )
}
