import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { callFunction, supabase } from '../lib/supabase'
import { MVILA, MVILA_KEYS } from '../lib/kituni'
import { CielAujourdhui } from '../components/CielAujourdhui'
import { MvilaDetail } from '../components/MvilaDetail'
import { CielCard } from '../components/CielDuJour'
import { MonTheme } from '../components/MonTheme'
import { ErrorText, MedicalNotice, Page } from '../components/ui'

type Lieu = { label: string; latitude: number; longitude: number }
type Naissance = { birth_date: string; birth_time: string | null; place_label: string }

/** Mon ciel : choix du modèle (Mvila ou thème natal) et données de naissance */
export default function Ciel() {
  const { profile, refreshProfile, tu } = useAuth()
  const [naissance, setNaissance] = useState<Naissance | null>(null)
  const [mode, setMode] = useState(profile?.ciel_mode ?? 'aucun')
  const [error, setError] = useState('')
  const [detail, setDetail] = useState<string | null>(null)
  const v = (a: string, b: string) => (tu ? a : b)

  useEffect(() => { setMode(profile?.ciel_mode ?? 'aucun') }, [profile?.ciel_mode])
  useEffect(() => {
    if (!profile) return
    supabase.from('birth_data').select('birth_date,birth_time,place_label').eq('user_id', profile.id).maybeSingle()
      .then(({ data }) => setNaissance(data as Naissance | null))
  }, [profile])

  const choisirMvila = async (key: string) => {
    if (!profile) return
    const { error } = await supabase.from('profiles').update({ mvila: key, ciel_mode: 'mvila' }).eq('id', profile.id)
    if (error) setError('Enregistrement impossible.'); else await refreshProfile()
  }
  // Changer de modèle : enregistré tout de suite si les données nécessaires existent déjà
  const changerMode = async (m: 'mvila' | 'natal') => {
    setMode(m)
    if (!profile) return
    if ((m === 'mvila' && profile.mvila) || (m === 'natal' && naissance)) {
      await supabase.from('profiles').update({ ciel_mode: m }).eq('id', profile.id)
      await refreshProfile()
    }
  }
  const desactiver = async () => {
    if (!profile) return
    await supabase.from('profiles').update({ ciel_mode: 'aucun' }).eq('id', profile.id)
    await refreshProfile()
  }
  const oublier = async () => {
    if (!confirm(v('Effacer ta date, ton heure et ton lieu de naissance, ainsi que ton thème ?', 'Effacer votre date, votre heure et votre lieu de naissance, ainsi que votre thème ?'))) return
    await supabase.rpc('forget_birth_data')
    setNaissance(null); await refreshProfile()
  }

  return (
    <Page back="/moi" title="Mon ciel" eyebrow="Le ciel du jour, selon le Ki-Tuni">
      {profile?.ciel_mode && profile.ciel_mode !== 'aucun' && <CielCard withLink={false} />}
      <CielAujourdhui />

      <section className="card space-y-3">
        <p className="eyebrow">{v('Comment veux-tu recevoir ton ciel ?', 'Comment voulez-vous recevoir votre ciel ?')}</p>
        <label className="flex items-start gap-3">
          <input type="radio" name="mode" checked={mode === 'mvila'} onChange={() => void changerMode('mvila')} className="mt-1" />
          <span><strong>Par mon Mvila</strong><br /><span className="text-sm opacity-75">{v('Tu choisis ton Mvila (ton signe solaire). Aucune donnée personnelle.', 'Vous choisissez votre Mvila (votre signe solaire). Aucune donnée personnelle.')}</span></span>
        </label>
        <label className="flex items-start gap-3">
          <input type="radio" name="mode" checked={mode === 'natal'} onChange={() => void changerMode('natal')} className="mt-1" />
          <span><strong>Par mon thème natal</strong><br /><span className="text-sm opacity-75">{v('Un message rien que pour toi, à partir de ta date, ton heure et ton lieu de naissance.', 'Un message rien que pour vous, à partir de votre date, votre heure et votre lieu de naissance.')}</span></span>
        </label>
        {profile?.ciel_mode !== 'aucun' && (
          <button className="text-sm underline opacity-70" onClick={desactiver}>{v('Je ne souhaite plus recevoir le ciel du jour', 'Je ne souhaite plus recevoir le ciel du jour')}</button>
        )}
      </section>

      {mode === 'mvila' && (
        <section className="card">
          <p className="eyebrow mb-1">{v('Ton Mvila', 'Votre Mvila')}</p>
          <p className="mb-3 text-xs opacity-60">{v('Touche un Mvila pour découvrir ses repères.', 'Touchez un Mvila pour découvrir ses repères.')}</p>
          <div className="grid grid-cols-2 gap-2">
            {MVILA_KEYS.map((k) => (
              <button key={k} onClick={() => setDetail(detail === k ? null : k)}
                className={`rounded-2xl border px-3 py-2 text-left text-sm ${profile?.mvila === k ? 'border-eau-500 bg-eau-50 dark:bg-nuit-800' : 'border-eau-100 dark:border-nuit-800'} ${detail === k ? 'ring-2 ring-eau-300' : ''}`}>
                <span className="font-poesie text-lg">{MVILA[k].luvila}</span>{profile?.mvila === k && <span className="ml-1 text-xs opacity-60">· {v('le tien', 'le vôtre')}</span>}<br />
                <span className="opacity-70">{MVILA[k].signe} · {MVILA[k].animal}</span><br />
                <span className="text-xs opacity-50">{MVILA[k].dates}</span>
              </button>
            ))}
          </div>
          {detail && (
            <MvilaDetail k={detail} estLeMien={profile?.mvila === detail}
              onChoisir={async () => { await choisirMvila(detail) }} onFermer={() => setDetail(null)} />
          )}
        </section>
      )}

      {mode === 'natal' && naissance && profile && <MonTheme userId={profile.id} heureConnue={Boolean(naissance.birth_time)} />}

      {mode === 'natal' && (naissance
        ? (
          <section className="card space-y-2">
            <p className="eyebrow">{v('Ta naissance', 'Votre naissance')}</p>
            <p>{new Date(naissance.birth_date + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
              {naissance.birth_time ? ` à ${naissance.birth_time.slice(0, 5)}` : ' (heure inconnue)'}</p>
            <p className="text-sm opacity-75">{naissance.place_label}</p>
            <div className="flex flex-wrap gap-2 pt-2">
              <button className="btn-ghost" onClick={() => setNaissance(null)}>Modifier</button>
              <button className="btn-ghost" onClick={oublier}>{v('Effacer mes données de naissance', 'Effacer mes données de naissance')}</button>
            </div>
          </section>
        )
        : <FormNaissance onSaved={async () => { await refreshProfile(); const { data } = await supabase.from('birth_data').select('birth_date,birth_time,place_label').eq('user_id', profile!.id).maybeSingle(); setNaissance(data as Naissance | null) }} />
      )}

      <ErrorText>{error}</ErrorText>
      <MedicalNotice />
    </Page>
  )
}

function FormNaissance({ onSaved }: { onSaved: () => Promise<void> }) {
  const { tu } = useAuth()
  const v = (a: string, b: string) => (tu ? a : b)
  const [date, setDate] = useState('')
  const [heure, setHeure] = useState('')
  const [heureInconnue, setHeureInconnue] = useState(false)
  const [query, setQuery] = useState('')
  const [lieux, setLieux] = useState<Lieu[] | null>(null)
  const [lieu, setLieu] = useState<Lieu | null>(null)
  const [accord, setAccord] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const chercher = async () => {
    if (query.trim().length < 2) return
    setBusy(true); setError('')
    try {
      const r = await callFunction<{ lieux: Lieu[] }>('ciel-natal', { action: 'lieux', query })
      setLieux(r.lieux)
    } catch { setError('La recherche du lieu n’a pas fonctionné. Réessaie dans un instant.') }
    setBusy(false)
  }

  const enregistrer = async () => {
    if (!date || !lieu || !accord || (!heure && !heureInconnue)) return
    setBusy(true); setError('')
    try {
      await callFunction('ciel-natal', { action: 'enregistrer', date, heure: heureInconnue ? null : heure, lieu, consentement: true })
      await onSaved()
    } catch (e) {
      const ctx = (e as { context?: Response }).context
      const msg = ctx ? (await ctx.json().catch(() => ({}))).error : null
      setError(msg ?? 'L’enregistrement n’a pas fonctionné. Réessaie dans un instant.')
    }
    setBusy(false)
  }

  return (
    <section className="card space-y-4">
      <p className="eyebrow">{v('Ta naissance', 'Votre naissance')}</p>
      <label className="block text-sm">Date de naissance
        <input className="input mt-1" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label className="block text-sm">Heure de naissance (heure locale)
        <input className="input mt-1" type="time" value={heure} disabled={heureInconnue} onChange={(e) => setHeure(e.target.value)} />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={heureInconnue} onChange={(e) => setHeureInconnue(e.target.checked)} />
        {v('Je ne connais pas mon heure de naissance', 'Je ne connais pas mon heure de naissance')}
      </label>
      {heureInconnue && <p className="text-xs opacity-70">{v('Sans l’heure, ton ascendant et tes maisons ne sont pas utilisés : le message reste juste, mais moins précis.', 'Sans l’heure, votre ascendant et vos maisons ne sont pas utilisés : le message reste juste, mais moins précis.')}</p>}

      <div className="text-sm">Lieu de naissance
        {lieu ? (
          <p className="mt-1">{lieu.label} <button className="ml-2 underline opacity-70" onClick={() => { setLieu(null); setLieux(null) }}>changer</button></p>
        ) : (
          <>
            <div className="mt-1 flex gap-2">
              <input className="input" placeholder="ex. Le Lamentin, Martinique" value={query} onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') void chercher() }} />
              <button className="btn-soft shrink-0" onClick={chercher} disabled={busy}>Chercher</button>
            </div>
            {lieux && lieux.length === 0 && <p className="mt-2 opacity-70">Aucun lieu trouvé. Précise la ville et le pays.</p>}
            {lieux && lieux.map((l) => (
              <button key={l.label + l.latitude} className="mt-2 block w-full rounded-xl border border-eau-100 px-3 py-2 text-left dark:border-nuit-800" onClick={() => setLieu(l)}>{l.label}</button>
            ))}
          </>
        )}
      </div>

      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={accord} onChange={(e) => setAccord(e.target.checked)} />
        <span>{v(
          'J’accepte que TEORA conserve ma date, mon heure et mon lieu de naissance pour calculer mon thème et m’écrire mon ciel du jour. Seuls TEORA et moi y avons accès. Je peux les effacer à tout moment.',
          'J’accepte que TEORA conserve ma date, mon heure et mon lieu de naissance pour calculer mon thème et m’écrire mon ciel du jour. Seuls TEORA et moi y avons accès. Je peux les effacer à tout moment.')}</span>
      </label>

      <button className="btn-primary w-full" onClick={enregistrer} disabled={busy || !date || !lieu || !accord || (!heure && !heureInconnue)}>
        {busy ? 'Un instant… (le premier calcul peut prendre une minute)' : 'Enregistrer et calculer mon thème'}
      </button>
      <ErrorText>{error}</ErrorText>
    </section>
  )
}
