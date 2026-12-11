import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { ErrorText, Page, Spinner } from '../../components/ui'

/** Le prompt de l'accompagnant « Mes phrases de méditation », modifiable par TEORA */
export default function GuideAccompagnant() {
  const [prompt, setPrompt] = useState<string | null>(null)
  const [initial, setInitial] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [aujourdhui, setAujourdhui] = useState<{ membres: number; messages: number } | null>(null)

  useEffect(() => {
    supabase.from('accompagnant_reglages').select('prompt').eq('id', 1).maybeSingle()
      .then(({ data }) => { setPrompt(data?.prompt ?? ''); setInitial(data?.prompt ?? '') })
    supabase.from('accompagnant_usage').select('messages').eq('day', new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Martinique' }).format(new Date()))
      .then(({ data }) => setAujourdhui({ membres: (data ?? []).length, messages: (data ?? []).reduce((s, r) => s + Number(r.messages), 0) }))
  }, [])

  if (prompt === null) return <Spinner />

  const enregistrer = async () => {
    setBusy(true); setError(''); setMessage('')
    const { error: e } = await supabase.from('accompagnant_reglages').update({ prompt, updated_at: new Date().toISOString() }).eq('id', 1)
    if (e) setError('Le prompt n’a pas pu être enregistré.')
    else { setInitial(prompt); setMessage('✓ Prompt enregistré. Il s’applique dès le prochain message des membres.') }
    setBusy(false)
  }

  return (
    <Page back="/guide" eyebrow="Semaine 2 · mes phrases de méditation" title="L’accompagnant">
      <section className="card space-y-2 text-sm leading-relaxed">
        <p>L’accompagnant (Claude) s’ouvre pour chaque membre <strong>dès la fin de l’étape 1</strong> et se referme à la fin de l’étape 2, dans la limite de 20 messages par jour. Toi, tu peux toujours l’essayer depuis la vue membre.</p>
        <p>Les conversations ne sont jamais enregistrées, et les fiches des membres ne sont visibles que par eux.</p>
        <p className="opacity-75">L’appli ajoute d’elle-même au prompt : le tutoiement ou le vouvoiement choisi par le membre, et l’usage des boutons de formulations et de la fiche.</p>
        {aujourdhui && <p className="opacity-75">Aujourd’hui : {aujourdhui.messages} message(s) de {aujourdhui.membres} membre(s).</p>}
      </section>
      <section className="card space-y-3">
        <label className="block text-sm">Prompt de l’accompagnant
          <textarea className="input mt-1 min-h-[28rem] font-mono !text-xs leading-relaxed" value={prompt} onChange={(e) => { setPrompt(e.target.value); setMessage('') }} />
        </label>
        {message && <p className="text-sm text-eau-700 dark:text-eau-200">{message}</p>}
        <ErrorText>{error}</ErrorText>
        <button className="btn-primary w-full" disabled={busy || prompt === initial || prompt.trim().length < 50} onClick={enregistrer}>Enregistrer le prompt</button>
      </section>
    </Page>
  )
}
