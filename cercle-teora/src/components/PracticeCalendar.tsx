import { useMemo, useState } from 'react'
import { todayISO } from '../lib/dates'
import { phaseDuJour, PHASES, PHASE_ORDER } from '../lib/lune'

export interface PracticeDay { day: string; moment: 'matin' | 'soir' }

/**
 * Calendrier : matin et soir (points), méditations du parcours (pastille dorée),
 * jours manqués de l'étape en cours (cercle pointillé), et les 8 phases de la Lune.
 */
export function PracticeCalendar({ logs, meditations = [], manques = [] }: { logs: PracticeDay[]; meditations?: string[]; manques?: string[] }) {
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

  const medites = useMemo(() => new Set(meditations), [meditations])
  const manquesSet = useMemo(() => new Set(manques), [manques])

  const [y, mo] = cursor.split('-').map(Number)
  const first = new Date(Date.UTC(y, mo - 1, 1))
  const daysInMonth = new Date(Date.UTC(y, mo, 0)).getUTCDate()
  const offset = (first.getUTCDay() + 6) % 7 // lundi = 0
  const label = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(first)

  const lunes = useMemo(() => Array.from({ length: daysInMonth }, (_, i) => phaseDuJour(`${cursor}-${String(i + 1).padStart(2, '0')}`)), [cursor, daysInMonth])
  const principales = lunes.map((p, i) => ({ ...p, jour: i + 1 })).filter((p) => PHASES[p.id].principale)

  const move = (n: number) => {
    const d = new Date(Date.UTC(y, mo - 1 + n, 1))
    setCursor(d.toISOString().slice(0, 7))
  }

  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between">
        <button className="btn-soft !px-3" onClick={() => move(-1)} aria-label="Mois précédent">‹</button>
        <p className="font-poesie text-xl capitalize">{label}</p>
        <button className="btn-soft !px-3" onClick={() => move(1)} aria-label="Mois suivant">›</button>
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
          const lune = lunes[i]
          const ph = PHASES[lune.id]
          const medite = medites.has(iso)
          const manque = manquesSet.has(iso)
          const titre = `${ph.nom}${lune.heure ? ' à ' + lune.heure : ''}${medite ? ' · méditation faite' : manque ? ' · méditation manquée' : ''}`
          return (
            <div key={iso} title={titre}
              className={`flex aspect-square flex-col items-center justify-center rounded-2xl text-sm ${isToday ? 'ring-1 ring-eau-300' : ''} ${s ? 'bg-eau-50 dark:bg-nuit-800' : ''} ${manque ? 'border border-dashed border-or-600/70' : ''}`}>
              <span className={`leading-none ${ph.principale ? 'text-base' : 'text-[11px] opacity-60'}`} aria-label={ph.nom}>{ph.symbole}</span>
              {medite
                ? <span className="flex h-5 w-5 items-center justify-center rounded-full bg-or-500 text-[11px] font-medium text-eau-950" aria-label={`${i + 1}, méditation faite`}>{i + 1}</span>
                : <span className={iso > today ? 'opacity-40' : ''}>{i + 1}</span>}
              <span className="mt-0.5 flex h-1.5 gap-1">
                {s?.has('matin') && <span className="h-1.5 w-1.5 rounded-full bg-amber-300" title="Matin" />}
                {s?.has('soir') && <span className="h-1.5 w-1.5 rounded-full bg-eau-500" title="Soir" />}
              </span>
            </div>
          )
        })}
      </div>
      {principales.length > 0 && (
        <ul className="mt-4 space-y-1 text-sm">
          {principales.map((p) => (
            <li key={p.jour} className="flex items-center gap-2">
              <span className="text-base leading-none">{PHASES[p.id].symbole}</span>
              <span>{PHASES[p.id].nom}</span>
              <span className="ml-auto opacity-60">{p.jour} {label.split(' ')[0]} à {p.heure}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 grid grid-cols-4 gap-x-2 gap-y-1 text-[11px] opacity-70">
        {PHASE_ORDER.map((id) => <span key={id} className="flex items-center gap-1"><span className="text-sm leading-none">{PHASES[id].symbole}</span>{PHASES[id].nom}</span>)}
      </div>
      <p className="mt-2 text-center text-[11px] opacity-50">Heures de Martinique</p>
      <div className="mt-4 flex justify-center gap-5 text-xs opacity-70">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-300" /> Matin</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-eau-500" /> Soir</span>
      </div>
      {(meditations.length > 0 || manques.length > 0) && (
        <div className="mt-2 flex justify-center gap-5 text-xs opacity-70">
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-or-500" /> Méditation faite</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-md border border-dashed border-or-600" /> Jour manqué</span>
        </div>
      )}
    </div>
  )
}
