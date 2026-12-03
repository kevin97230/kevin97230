import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { BRAND } from '../../config'
import type { Theme } from '../../lib/types'
import { ErrorText, Page, Spinner } from '../../components/ui'

/** Thèmes de la Bibliothèque et repères de la méthode (page « La méthode ») */
export default function GuideThemes() {
  const [themes, setThemes] = useState<Theme[] | null>(null)
  const [newName, setNewName] = useState('')
  const [error, setError] = useState('')

  const load = async () => {
    const { data } = await supabase.from('themes').select('*').order('position')
    setThemes((data as Theme[]) ?? [])
  }
  useEffect(() => { void load() }, [])
  if (!themes) return <Spinner />

  const add = async () => {
    if (!newName.trim()) return
    const { error } = await supabase.from('themes').insert({ name: newName.trim(), position: themes.length })
    if (error) setError('Ce thème existe peut-être déjà.')
    else { setNewName(''); setError(''); await load() }
  }

  return (
    <Page back="/guide/contenus" title="Thèmes" eyebrow="Bibliothèque et méthode Makuku Matatu">
      <p className="text-sm opacity-80">
        Les thèmes cochés « méthode » apparaissent sur la page <em>La méthode {BRAND.methode}</em> avec leur description.
        Écris toujours les termes exactement ainsi : {Object.values(BRAND).filter((v) => v !== BRAND.methode).join(', ')}.
      </p>
      {themes.map((th) => <ThemeRow key={th.id} theme={th} onChange={load} />)}
      <div className="card flex gap-2 !p-4">
        <input className="input" placeholder="Nouveau thème" value={newName} onChange={(e) => setNewName(e.target.value)} />
        <button className="btn-primary shrink-0" onClick={add}>Ajouter</button>
      </div>
      <ErrorText>{error}</ErrorText>
    </Page>
  )
}

function ThemeRow({ theme, onChange }: { theme: Theme; onChange: () => void }) {
  const [t, setT] = useState(theme)
  const [saved, setSaved] = useState(false)
  const dirty = t.name !== theme.name || t.description !== theme.description || t.is_method !== theme.is_method || t.position !== theme.position

  const save = async () => {
    await supabase.from('themes').update({ name: t.name.trim(), description: t.description, is_method: t.is_method, position: t.position }).eq('id', t.id)
    setSaved(true); setTimeout(() => setSaved(false), 2000); onChange()
  }
  const remove = async () => {
    if (!window.confirm(`Supprimer le thème « ${theme.name} » ? Les contenus restent, sans thème.`)) return
    await supabase.from('themes').delete().eq('id', t.id); onChange()
  }

  return (
    <div className="card space-y-3 !p-4">
      <div className="flex gap-2">
        <input className="input font-poesie text-xl" value={t.name} onChange={(e) => setT({ ...t, name: e.target.value })} />
        <input className="input w-20 shrink-0 text-center" type="number" aria-label="Ordre" value={t.position} onChange={(e) => setT({ ...t, position: Number(e.target.value) })} />
      </div>
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" className="h-5 w-5 accent-eau-500" checked={t.is_method} onChange={(e) => setT({ ...t, is_method: e.target.checked })} />
        Repère de la méthode (affiché sur la page « La méthode »)
      </label>
      {t.is_method && (
        <textarea className="input min-h-[110px]" placeholder="Ce que ce repère signifie, en quelques phrases simples…"
          value={t.description} onChange={(e) => setT({ ...t, description: e.target.value })} />
      )}
      <div className="flex items-center gap-3">
        <button className="btn-primary flex-1" onClick={save} disabled={!dirty}>{saved ? 'Enregistré ✓' : 'Enregistrer'}</button>
        <button className="text-sm text-rose-700 underline" onClick={remove}>Supprimer</button>
      </div>
    </div>
  )
}
