export type Role = 'guide' | 'member'
export type MemberStatus = 'invited' | 'active' | 'paused' | 'closed'
export type AccessType = 'cycle_3_mois' | 'abonnement' | 'offert'
export type ContentKind = 'poesie' | 'meditation' | 'rituel' | 'astuce'

export interface Profile {
  id: string
  email: string
  display_name: string
  role: Role
  status: MemberStatus
  access_type: AccessType
  access_ends_at: string | null
  tutoiement: boolean
  consent_at: string | null
  phrases_consent_at?: string | null
  ciel_mode?: 'aucun' | 'mvila' | 'natal'
  mvila?: string | null
  guide_note?: string | null
  created_at: string
}

export interface AudioAsset {
  id: string
  title: string
  duration_seconds: number | null
}

export interface Content {
  id: string
  kind: ContentKind
  title: string
  body: string
  audio_id: string | null
  theme_id: string | null
  in_library: boolean
  published: boolean
  parcours_etape?: number | null
  created_at: string
  audio?: AudioAsset | null
  theme?: { id: string; name: string } | null
}

export interface DaySchedule {
  day: string
  question: string | null
  morning_content_id: string | null
  evening_content_id: string | null
  morning?: Content | null
  evening?: Content | null
}

export interface EcouteMessage {
  id: string
  member_id: string
  sender_id: string | null
  from_guide: boolean
  body: string
  audio_path: string | null
  duration_seconds: number | null
  read_at: string | null
  created_at: string
}

export interface Post {
  id: string
  author_id: string | null
  kind: 'publication' | 'temoignage' | 'seance_live'
  status: 'en_attente' | 'publie' | 'refuse'
  title: string | null
  body: string
  live_url: string | null
  live_at: string | null
  created_at: string
  published_at: string | null
}

export interface Theme { id: string; name: string; description: string; is_method: boolean; position: number }

export const ACCESS_LABEL: Record<AccessType, string> = {
  cycle_3_mois: 'Cycle de 3 mois',
  abonnement: 'Abonnement',
  offert: 'Offert',
}

export const STATUS_LABEL: Record<MemberStatus, string> = {
  invited: 'Invité·e',
  active: 'Actif·ve',
  paused: 'En pause',
  closed: 'Clos',
}

export const CONTENT_SELECT = '*, audio:audio_assets(id,title,duration_seconds), theme:themes(id,name)'
