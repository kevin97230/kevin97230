import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { addDays, todayISO } from './dates'
import type { AudioAsset } from './types'

/** Durée d'une étape du parcours, en jours de méditation */
export const JOURS_PAR_ETAPE = 7

export interface ParcoursRow {
  user_id: string
  commence_le: string
  etape: number
  etape_debut: string | null
  prochaine_des: string | null
  manques_vus: string | null
}
export interface ParcoursJour { day: string; etape: number }
export interface Meditation {
  id: string
  title: string
  body: string
  parcours_etape: number
  audio_id: string | null
  audio?: AudioAsset | null
}

export type Phase =
  | 'indisponible'   // aucune méditation d'étape 1 publiée
  | 'a_commencer'    // le membre n'a pas encore commencé
  | 'en_cours'       // étape en cours
  | 'attente'        // étape terminée, la suivante s'ouvre demain
  | 'prete'          // étape suivante ouverte, à commencer
  | 'suite_a_venir'  // étape terminée, la suite n'est pas encore publiée

export interface EtatParcours {
  phase: Phase
  etape: number
  meditation: Meditation | null          // méditation de l'étape en cours (ou à commencer)
  faits: number                          // jours validés dans l'étape en cours
  faitAujourdhui: boolean
  jourDuJour: number                     // « Jour N sur 7 »
  manques: string[]                      // jours manqués dans l'étape en cours (tous)
  manquesNonVus: string[]                // jours manqués que le membre n'a pas encore vus
  etapes: { numero: number; titre: string | null; statut: 'faite' | 'en_cours' | 'a_venir' }[]
}

/** Jours manqués dans l'étape en cours : du début de l'étape à hier, sans méditation validée */
export function joursManques(p: ParcoursRow, jours: ParcoursJour[], today = todayISO()): string[] {
  if (!p.etape_debut) return []
  const faits = new Set(jours.filter((j) => j.etape === p.etape && j.day >= p.etape_debut!).map((j) => j.day))
  const out: string[] = []
  for (let d = p.etape_debut; d < today; d = addDays(d, 1)) if (!faits.has(d)) out.push(d)
  return out
}

export function etatParcours(p: ParcoursRow | null, jours: ParcoursJour[], meditations: Meditation[], today = todayISO()): EtatParcours {
  const parEtape = new Map<number, Meditation>()
  for (const m of meditations) if (!parEtape.has(m.parcours_etape)) parEtape.set(m.parcours_etape, m)
  const numeros = [...parEtape.keys()].sort((a, b) => a - b)
  const etape = p?.etape ?? 1
  const meditation = parEtape.get(etape) ?? null

  const faits = p?.etape_debut ? jours.filter((j) => j.etape === etape && j.day >= p.etape_debut!).length : 0
  const faitAujourdhui = jours.some((j) => j.day === today)
  const manques = p ? joursManques(p, jours, today) : []
  const manquesNonVus = manques.filter((d) => !p?.manques_vus || d > p.manques_vus)

  let phase: Phase
  if (!p) phase = parEtape.has(1) ? 'a_commencer' : 'indisponible'
  else if (p.etape_debut) phase = 'en_cours'
  else if (p.prochaine_des && today < p.prochaine_des) phase = 'attente'
  else phase = meditation ? 'prete' : 'suite_a_venir'

  const max = Math.max(etape, ...numeros, 1)
  const etapes = Array.from({ length: max }, (_, i) => {
    const n = i + 1
    const statut: 'faite' | 'en_cours' | 'a_venir' = p && n < etape ? 'faite' : p && n === etape && p.etape_debut ? 'en_cours' : 'a_venir'
    return { numero: n, titre: parEtape.get(n)?.title ?? null, statut }
  })

  return {
    phase, etape, meditation, faits, faitAujourdhui,
    jourDuJour: Math.min(faits + (faitAujourdhui ? 0 : 1), JOURS_PAR_ETAPE),
    manques, manquesNonVus, etapes,
  }
}

/** Titre d'une étape sans le préfixe « Étape N · » que TEORA met souvent dans le titre */
export function titreCourt(titre: string | null | undefined): string {
  return (titre ?? '').replace(/^\s*[ée]tape\s*\d+\s*[·:.\-–—]?\s*/i, '').trim()
}

/** Charge et tient à jour le parcours du membre connecté */
export function useParcours(userId: string | undefined) {
  const [row, setRow] = useState<ParcoursRow | null>(null)
  const [jours, setJours] = useState<ParcoursJour[]>([])
  const [meditations, setMeditations] = useState<Meditation[]>([])
  const [loaded, setLoaded] = useState(false)

  const load = useCallback(async () => {
    if (!userId) return
    const [p, j, m] = await Promise.all([
      supabase.from('parcours').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('parcours_jours').select('day,etape').eq('user_id', userId).order('day'),
      supabase.from('contents').select('id,title,body,parcours_etape,audio_id,audio:audio_assets(id,title,duration_seconds)')
        .eq('kind', 'meditation').eq('published', true).not('parcours_etape', 'is', null)
        .order('parcours_etape').order('created_at'),
    ])
    setRow((p.data as ParcoursRow | null) ?? null)
    setJours((j.data as ParcoursJour[]) ?? [])
    setMeditations((m.data as unknown as Meditation[]) ?? [])
    setLoaded(true)
  }, [userId])

  useEffect(() => { void load() }, [load])

  const etat = etatParcours(row, jours, meditations)

  const call = useCallback(async (fn: 'parcours_commencer' | 'parcours_recommencer' | 'parcours_poursuivre') => {
    const { error } = await supabase.rpc(fn)
    await load()
    if (error) throw new Error(error.message)
  }, [load])

  const valider = useCallback(async (contentId: string) => {
    const { data, error } = await supabase.rpc('parcours_valider', { p_content_id: contentId })
    await load()
    if (error) throw new Error(error.message)
    return data as { valide: boolean; faits?: number; etape_terminee?: boolean }
  }, [load])

  return { loaded, row, jours, meditations, etat, reload: load, commencer: () => call('parcours_commencer'),
    recommencer: () => call('parcours_recommencer'), poursuivre: () => call('parcours_poursuivre'), valider }
}
