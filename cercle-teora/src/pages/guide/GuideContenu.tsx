import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { formatDuration } from '../../lib/dates'
import { CONTENT_SELECT, type Content, type ContentKind } from '../../lib/types'
import { AudioPlayer } from '../../components/AudioPlayer'
import { ErrorText, Page, Spinner } from '../../components/ui'

const KINDS: { value: ContentKind; label: string }[] = [
  { value: 'poesie', label: 'Poésie' },
  { value: 'meditation', label: 'Méditation' },
  { value: 'rituel', label: 'Rituel du soir' },
  { value: 'astuce', label: 'Astuce' },
]

/** Lit la durée d'un fichier audio local avant l'envoi */
function readDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const a = document.createElement('audio')
    a.preload = 'metadata'
    a.onloadedmetadata = () => { resolve(isFinite(a.duration) ? Math.round(a.duration) : null); URL.revokeObjectURL(a.src) }
    a.onerror = () => resolve(null)
    a.src = URL.createObjectURL(file)
  })
}

export default function GuideContenu() {
  const { id } = useParams()
  const isNew = id === 'nouveau'
  const nav = useNavigate()
  const [loading, setLoading] = useState(!isNew)
  const [themes, setThemes] = useState<{ id: string; name: string }[]>([])
  const [kind, setKind] = useState<ContentKind>('poesie')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [themeId, setThemeId] = useState('')
  const [newTheme, setNewTheme] = useState('')
  const [inLibrary, setInLibrary] = useState(true)
  const [published, setPublished] = useState(true)
  const [etape, setEtape] = useState('')
  const [audio, setAudio] = useState<Content['audio']>(null)
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.from('themes').select('id,name').order('position').then(({ data }) => setThemes(data ?? []))
    if (isNew) return
    supabase.from('contents').select(CONTENT_SELECT).eq('id', id!).single().then(({ data }) => {
      const c = data as Content
      if (c) {
        setKind(c.kind); setTitle(c.title); setBody(c.body); setThemeId(c.theme_id ?? '')
        setInLibrary(c.in_library); setPublished(c.published); setAudio(c.audio ?? null)
        setEtape(c.parcours_etape ? String(c.parcours_etape) : '')
      }
      setLoading(false)
    })
  }, [id, isNew])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      let theme_id: string | null = themeId || null
      if (newTheme.trim()) {
        const { data, error } = await supabase.from('themes').insert({ name: newTheme.trim(), position: themes.length }).select('id').single()
        if (error) throw new Error('Ce thème existe peut-être déjà.')
        theme_id = data.id
      }

      let audio_id = audio?.id ?? null
      if (file) {
        setBusy('Envoi de l’audio… (cela peut prendre quelques minutes pour un long fichier)')
        const duration = await readDuration(file)
        const ext = (file.name.split('.').pop() || 'mp3').toLowerCase()
        const path = `${kind}/${crypto.randomUUID()}.${ext}`
        const up = await supabase.storage.from('audio').upload(path, file, { contentType: file.type || 'audio/mpeg', upsert: false })
        if (up.error) throw new Error('L’audio n’a pas pu être envoyé : ' + up.error.message)
        const { data, error } = await supabase.from('audio_assets')
          .insert({ storage_path: path, title: title.trim(), duration_seconds: duration, mime_type: file.type }).select('id').single()
        if (error) throw error
        audio_id = data.id
      }

      setBusy('Enregistrement…')
      const parcours_etape = kind === 'meditation' && etape ? Number(etape) : null
      const row = { kind, title: title.trim(), body, theme_id, in_library: inLibrary, published, audio_id, parcours_etape }
      const res = isNew
        ? await supabase.from('contents').insert(row).select('id').single()
        : await supabase.from('contents').update(row).eq('id', id!).select('id').single()
      if (res.error) throw res.error
      nav('/guide/contenus')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’enregistrement.')
    } finally {
      setBusy('')
    }
  }

  const remove = async () => {
    if (!window.confirm('Supprimer ce contenu ? (Il disparaîtra aussi du programme.)')) return
    await supabase.from('contents').delete().eq('id', id!)
    nav('/guide/contenus')
  }

  if (loading) return <Spinner />

  return (
    <Page back="/guide/contenus" title={isNew ? 'Nouveau contenu' : 'Modifier le contenu'}>
      <form onSubmit={save} className="space-y-4">
        <label className="block"><span className="label">Type</span>
          <select className="input" value={kind} onChange={(e) => setKind(e.target.value as ContentKind)}>
            {KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
          </select>
        </label>
        {kind === 'meditation' && (
          <label className="block"><span className="label">Parcours de méditation</span>
            <select className="input" value={etape} onChange={(e) => setEtape(e.target.value)}>
              <option value="">— Hors parcours —</option>
              {Array.from({ length: 8 }, (_, i) => <option key={i + 1} value={i + 1}>Étape {i + 1} (7 jours)</option>)}
            </select>
            <span className="mt-1 block text-xs opacity-60">
              Chaque membre fait cette méditation 7 jours d’affilée ; l’étape suivante s’ouvre ensuite.
              {' '}Le jour est validé quand l’audio est écouté jusqu’au bout.
            </span>
          </label>
        )}
        <label className="block"><span className="label">Titre</span>
          <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="block"><span className="label">{kind === 'poesie' ? 'Texte de la poésie' : 'Texte (facultatif)'}</span>
          <textarea className={`input min-h-[220px] ${kind === 'poesie' ? 'font-poesie text-xl' : ''}`} value={body} onChange={(e) => setBody(e.target.value)} />
        </label>
        <label className="block"><span className="label">Thème</span>
          <select className="input" value={themeId} onChange={(e) => setThemeId(e.target.value)}>
            <option value="">— Aucun —</option>
            {themes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <input className="input mt-2" placeholder="…ou créer un nouveau thème" value={newTheme} onChange={(e) => setNewTheme(e.target.value)} />
        </label>

        <div className="card space-y-3 !p-4">
          <span className="label">Audio {kind === 'poesie' ? '(facultatif)' : ''}</span>
          {audio && !file && (
            <>
              <AudioPlayer audioId={audio.id} title={title} duration={audio.duration_seconds} compact />
              <p className="text-xs opacity-60">Audio actuel{audio.duration_seconds ? ` · ${formatDuration(audio.duration_seconds)}` : ''}. Choisis un fichier ci-dessous pour le remplacer.</p>
            </>
          )}
          <input type="file" accept="audio/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full text-sm" />
          <p className="text-xs opacity-60">Conseil : MP3 mono 96 kbit/s (≈ 35 Mo pour 50 minutes). Le fichier est stocké dans un espace privé.</p>
        </div>

        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-eau-500" checked={inLibrary} onChange={(e) => setInLibrary(e.target.checked)} />
          Visible dans la Bibliothèque
        </label>
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-eau-500" checked={published} onChange={(e) => setPublished(e.target.checked)} />
          Publié (décocher = brouillon invisible des membres)
        </label>

        <ErrorText>{error}</ErrorText>
        {busy && <p className="text-sm opacity-80">{busy}</p>}
        <button className="btn-primary w-full" disabled={Boolean(busy)}>Enregistrer</button>
        {!isNew && <button type="button" className="w-full text-sm text-rose-700 underline" onClick={remove}>Supprimer ce contenu</button>}
      </form>
    </Page>
  )
}
