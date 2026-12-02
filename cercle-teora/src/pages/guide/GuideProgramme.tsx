import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { addDays, formatDay, todayISO } from '../../lib/dates'
import type { Content, DaySchedule } from '../../lib/types'
import { Page, Spinner } from '../../components/ui'

const WEEKS = 6

export default function GuideProgramme() {
  const today = todayISO()
  const [rows, setRows] = useState<Map<string, DaySchedule> | null>(null)
  const [contents, setContents] = useState<Content[]>([])
  const [editing, setEditing] = useState<string | null>(null)
  const [start, setStart] = useState(today)

  const load = async () => {
    const [s, c] = await Promise.all([
      supabase.from('daily_schedule').select('*').gte('day', start).lte('day', addDays(start, WEEKS * 7 - 1)),
      supabase.from('contents').select('id,kind,title,published').order('title'),
    ])
    setRows(new Map(((s.data as DaySchedule[]) ?? []).map((r) => [r.day, r])))
    setContents((c.data as Content[]) ?? [])
  }
  useEffect(() => { void load() }, [start]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!rows) return <Spinner />
  const title = (id: string | null) => contents.find((c) => c.id === id)?.title
  const days = Array.from({ length: WEEKS * 7 }, (_, i) => addDays(start, i))

  return (
    <Page title="Programme" eyebrow={`Matin et soir · ${WEEKS} semaines`}>
      <div className="flex justify-between">
        <button className="btn-soft" onClick={() => setStart(addDays(start, -7))}>‹ Semaine précédente</button>
        <button className="btn-soft" onClick={() => setStart(addDays(start, 7))}>Semaine suivante ›</button>
      </div>
      {contents.length === 0 && (
        <p className="card text-sm">Commence par <Link className="underline" to="/guide/contenus/nouveau">créer une poésie ou un rituel</Link>.</p>
      )}
      <ul className="space-y-2">
        {days.map((d) => {
          const r = rows.get(d)
          const isEditing = editing === d
          return (
            <li key={d} className={`card !p-4 ${d === today ? 'ring-1 ring-eau-300' : ''} ${d < today ? 'opacity-60' : ''}`}>
              <button className="w-full text-left" onClick={() => setEditing(isEditing ? null : d)}>
                <p className="eyebrow capitalize">{formatDay(d)}{d === today ? ' · aujourd’hui' : ''}</p>
                <p className="mt-1 text-sm">☀︎ {title(r?.morning_content_id ?? null) ?? <em className="opacity-50">pas de poésie</em>}</p>
                <p className="text-sm">？ {r?.question ? <span className="opacity-90">{r.question}</span> : <em className="opacity-50">pas de question</em>}</p>
                <p className="text-sm">☾ {title(r?.evening_content_id ?? null) ?? <em className="opacity-50">pas de rituel</em>}</p>
              </button>
              {isEditing && <DayEditor day={d} row={r} contents={contents} onSaved={() => { setEditing(null); void load() }} />}
            </li>
          )
        })}
      </ul>
    </Page>
  )
}

function DayEditor({ day, row, contents, onSaved }: { day: string; row?: DaySchedule; contents: Content[]; onSaved: () => void }) {
  const [morning, setMorning] = useState(row?.morning_content_id ?? '')
  const [question, setQuestion] = useState(row?.question ?? '')
  const [evening, setEvening] = useState(row?.evening_content_id ?? '')
  const [busy, setBusy] = useState(false)
  const morningOptions = contents.filter((c) => c.kind === 'poesie' || c.kind === 'meditation' || c.kind === 'astuce')
  const eveningOptions = contents.filter((c) => c.kind === 'rituel' || c.kind === 'meditation')

  const save = async () => {
    setBusy(true)
    await supabase.from('daily_schedule').upsert({
      day, morning_content_id: morning || null, question: question.trim() || null, evening_content_id: evening || null,
    })
    setBusy(false); onSaved()
  }

  return (
    <div className="mt-4 space-y-3 border-t border-eau-100 pt-4 dark:border-nuit-800">
      <label className="block"><span className="label">Matin — poésie du jour</span>
        <select className="input" value={morning} onChange={(e) => setMorning(e.target.value)}>
          <option value="">—</option>
          {morningOptions.map((c) => <option key={c.id} value={c.id}>{c.title}{!c.published ? ' (brouillon)' : ''}</option>)}
        </select>
      </label>
      <label className="block"><span className="label">Question du jour</span>
        <textarea className="input" rows={2} value={question} onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ex. : Qu’est-ce qui, aujourd’hui, mérite ma gratitude ?" />
      </label>
      <label className="block"><span className="label">Soir — rituel audio</span>
        <select className="input" value={evening} onChange={(e) => setEvening(e.target.value)}>
          <option value="">—</option>
          {eveningOptions.map((c) => <option key={c.id} value={c.id}>{c.title}{!c.published ? ' (brouillon)' : ''}</option>)}
        </select>
      </label>
      <button className="btn-primary w-full" onClick={save} disabled={busy}>Enregistrer ce jour</button>
    </div>
  )
}
