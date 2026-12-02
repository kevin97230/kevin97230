import { useMemo, useState } from 'react'
import { todayISO } from '../lib/dates'

export interface PracticeDay { day: string; moment: 'matin' | 'soir' }

/** Calendrier doux : des points, jamais de compteur ni de série « cassée » */
export function PracticeCalendar({ logs }: { logs: PracticeDay[] }) {
  const today = todayISO()
  const [cursor, setCursor] = useState(() => today.slice(0, 7)) // AAAA-MM
  const map = useMemo(() => {
    const m = new Map<string, Set<string>>()
    for (const l of logs) {
      if (!m.has(l.day)) m.set(l.day, new Set())
      m.get(l.day)!.add(l.moment)
    }
    return m
  }, [logs])

  const [y, mo] = cursor.split('-').map(Number)
  const first = new Date(Date.UTC(y, mo - 1, 1))
  const daysInMonth = new Date(Date.UTC(y, mo, 0)).getUTCDate()
  const offset = (first.getUTCDay() + 6) % 7 // lundi = 0
  const label = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(first)

  const move = (n: number) => {
    const d = new Date(Date.UTC(y, mo - 1 + n, 1))
    setCursor(d.toISOString().slice(0, 7))
  }

  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between">
        <button className="btn-soft !px-3" onClick={() => move(-1)} aria-label="Mois précédent">‹</button>
        <p className="font-poesie text-xl capitalize">{label}</p>
        <button className="btn-soft !px-3" onClick={() => move(1)} aria-label="Mois suivant" disabled={cursor >= today.slice(0, 7)}>›</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] opacity-50">
        {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <span key={i}>{d}</span>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: offset }).map((_, i) => <span key={'e' + i} />)}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const iso = `${cursor}-${String(i + 1).padStart(2, '0')}`
          const s = map.get(iso)
          const isToday = iso === today
          return (
            <div key={iso} className={`flex aspect-square flex-col items-center justify-center rounded-2xl text-sm ${isToday ? 'ring-1 ring-eau-300' : ''} ${s ? 'bg-eau-50 dark:bg-nuit-800' : ''}`}>
              <span className={iso > today ? 'opacity-30' : ''}>{i + 1}</span>
              <span className="mt-0.5 flex h-1.5 gap-1">
                {s?.has('matin') && <span className="h-1.5 w-1.5 rounded-full bg-amber-300" title="Matin" />}
                {s?.has('soir') && <span className="h-1.5 w-1.5 rounded-full bg-eau-500" title="Soir" />}
              </span>
            </div>
          )
        })}
      </div>
      <div className="mt-4 flex justify-center gap-5 text-xs opacity-70">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-300" /> Matin</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-eau-500" /> Soir</span>
      </div>
    </div>
  )
}
