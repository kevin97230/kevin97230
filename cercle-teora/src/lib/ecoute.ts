import { useCallback, useEffect, useRef, useState } from 'react'
import { callFunction, supabase } from './supabase'
import type { EcouteMessage } from './types'
import type { Recording } from '../components/VoiceRecorder'

/** Fil privé membre ↔ guide (utilisé côté membre et côté guide) */
export function useThread(memberId: string | undefined, asGuide: boolean) {
  const [messages, setMessages] = useState<EcouteMessage[] | null>(null)
  const [sending, setSending] = useState(false)
  const bottom = useRef<HTMLDivElement>(null)

  const load = useCallback(async () => {
    if (!memberId) return
    const { data } = await supabase.from('ecoute_messages').select('*').eq('member_id', memberId).order('created_at')
    setMessages((data as EcouteMessage[]) ?? [])
    await supabase.rpc('mark_thread_read', { p_member_id: memberId })
  }, [memberId])

  useEffect(() => {
    if (!memberId) return
    void load()
    const ch = supabase.channel(`ecoute-${memberId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'ecoute_messages', filter: `member_id=eq.${memberId}` },
        (payload) => {
          setMessages((m) => (m && !m.some((x) => x.id === (payload.new as EcouteMessage).id) ? [...m, payload.new as EcouteMessage] : m))
          supabase.rpc('mark_thread_read', { p_member_id: memberId }).then(() => {}, () => {})
        })
      .subscribe()
    return () => { void supabase.removeChannel(ch) }
  }, [memberId, load])

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages?.length])

  const insert = async (row: Partial<EcouteMessage>) => {
    const { data: u } = await supabase.auth.getUser()
    const { data, error } = await supabase.from('ecoute_messages')
      .insert({ member_id: memberId, sender_id: u.user!.id, from_guide: asGuide, ...row })
      .select().single()
    if (error) throw error
    setMessages((m) => (m && !m.some((x) => x.id === data.id) ? [...m, data as EcouteMessage] : m))
    // Notification au destinataire (ne bloque pas l'envoi en cas d'échec)
    callFunction('notify', { message_id: data.id }).catch(() => undefined)
  }

  const sendText = async (body: string) => {
    setSending(true)
    try { await insert({ body: body.trim() }) } finally { setSending(false) }
  }

  const sendVoice = async (r: Recording) => {
    setSending(true)
    try {
      const path = `${memberId}/${crypto.randomUUID()}.${r.ext}`
      const { error } = await supabase.storage.from('voice').upload(path, r.blob, { contentType: r.mime, upsert: false })
      if (error) throw error
      await insert({ audio_path: path, duration_seconds: r.seconds })
    } finally { setSending(false) }
  }

  return { messages, sending, sendText, sendVoice, bottom }
}
