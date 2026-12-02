import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { todayISO } from './dates'
import { CONTENT_SELECT, type DaySchedule } from './types'

/** Programme du jour + état de la pratique du membre */
export function useToday() {
  const day = todayISO()
  const [schedule, setSchedule] = useState<DaySchedule | null>(null)
  const [done, setDone] = useState<{ matin: boolean; soir: boolean }>({ matin: false, soir: false })
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const [s, p] = await Promise.all([
      supabase.from('daily_schedule')
        .select(`*, morning:contents!daily_schedule_morning_content_id_fkey(${CONTENT_SELECT}), evening:contents!daily_schedule_evening_content_id_fkey(${CONTENT_SELECT})`)
        .eq('day', day).maybeSingle(),
      supabase.from('practice_logs').select('moment').eq('day', day),
    ])
    setSchedule((s.data as DaySchedule) ?? null)
    const moments = (p.data ?? []).map((r: { moment: string }) => r.moment)
    setDone({ matin: moments.includes('matin'), soir: moments.includes('soir') })
    setLoading(false)
  }, [day])

  useEffect(() => { void load() }, [load])

  const markPractice = async (moment: 'matin' | 'soir') => {
    setDone((d) => ({ ...d, [moment]: true }))
    const { error } = await supabase.rpc('mark_practice', { p_moment: moment })
    if (error) setDone((d) => ({ ...d, [moment]: false }))
  }

  return { day, schedule, done, loading, markPractice, reload: load }
}
