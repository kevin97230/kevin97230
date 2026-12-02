-- =====================================================================
-- Cercle TEORA — schéma v1 (le noyau)
-- Fuseau de référence : America/Martinique (UTC-4, pas d'heure d'été)
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------
create type public.user_role     as enum ('guide', 'member');
create type public.member_status as enum ('invited', 'active', 'paused', 'closed');
create type public.access_type   as enum ('cycle_3_mois', 'abonnement', 'offert');
create type public.content_kind  as enum ('poesie', 'meditation', 'rituel', 'astuce');
create type public.practice_moment as enum ('matin', 'soir');
create type public.post_kind     as enum ('publication', 'temoignage', 'seance_live');
create type public.post_status   as enum ('en_attente', 'publie', 'refuse');
create type public.access_source as enum ('manuel', 'stripe');

-- Date du jour dans le fuseau du Centre
create or replace function public.teora_today()
returns date language sql stable as $$
  select (now() at time zone 'America/Martinique')::date
$$;

-- ---------------------------------------------------------------------
-- Profils (1 ligne par compte auth.users)
-- ---------------------------------------------------------------------
create table public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  email           text not null,
  display_name    text not null default '',
  role            public.user_role     not null default 'member',
  status          public.member_status not null default 'invited',
  access_type     public.access_type   not null default 'offert',
  access_ends_at  date,                          -- null = sans date de fin
  tutoiement      boolean not null default true, -- préférence d'adresse
  consent_at      timestamptz,                   -- consentement RGPD explicite
  consent_version text,
  guide_note      text,                          -- note privée du guide
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Historique des périodes d'accès (prêt pour Stripe : source = 'stripe')
create table public.access_periods (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  access_type  public.access_type not null,
  starts_on    date not null default public.teora_today(),
  ends_on      date,
  source       public.access_source not null default 'manuel',
  external_ref text,          -- ex. id d'abonnement Stripe (plus tard)
  created_by   uuid references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now()
);

-- Préparation paiement (non utilisé en v1)
create table public.billing_customers (
  user_id     uuid primary key references public.profiles(id) on delete cascade,
  provider    text not null default 'stripe',
  customer_id text not null unique,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Appareils (2 max par membre) — liés à la session Supabase Auth
-- ---------------------------------------------------------------------
create table public.device_sessions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  device_id   text not null,          -- identifiant aléatoire stocké sur l'appareil
  session_id  uuid not null,          -- claim "session_id" du JWT Supabase
  label       text not null default '',
  created_at  timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  unique (user_id, device_id)
);
create index on public.device_sessions (user_id, created_at);

-- ---------------------------------------------------------------------
-- Contenus
-- ---------------------------------------------------------------------
create table public.themes (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  position   int  not null default 0,
  created_at timestamptz not null default now()
);

create table public.audio_assets (
  id               uuid primary key default gen_random_uuid(),
  storage_path     text not null unique,   -- chemin dans le bucket privé "audio"
  title            text not null,
  duration_seconds int,
  mime_type        text,
  created_at       timestamptz not null default now()
);

-- Filigrane (plus tard) : une version audio propre à chaque membre.
-- La fonction begin_listen() la choisit déjà si elle existe.
create table public.audio_renditions (
  id           uuid primary key default gen_random_uuid(),
  audio_id     uuid not null references public.audio_assets(id) on delete cascade,
  user_id      uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null,
  created_at   timestamptz not null default now(),
  unique (audio_id, user_id)
);

create table public.contents (
  id           uuid primary key default gen_random_uuid(),
  kind         public.content_kind not null,
  title        text not null,
  body         text not null default '',
  audio_id     uuid references public.audio_assets(id) on delete set null,
  theme_id     uuid references public.themes(id) on delete set null,
  in_library   boolean not null default true,   -- visible dans la Bibliothèque
  published    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index on public.contents (kind, theme_id);

-- Programme quotidien (matin + soir), préparé à l'avance par le guide
create table public.daily_schedule (
  day                 date primary key,
  morning_content_id  uuid references public.contents(id) on delete set null,
  question            text,
  evening_content_id  uuid references public.contents(id) on delete set null,
  updated_at          timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Pratique, journal, écoute des audios
-- ---------------------------------------------------------------------
create table public.journal_entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  day        date not null,
  question   text not null default '',
  answer     text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, day)
);

create table public.practice_logs (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  day        date not null default public.teora_today(),
  moment     public.practice_moment not null,
  created_at timestamptz not null default now(),
  primary key (user_id, day, moment)
);

create table public.playback_progress (
  user_id          uuid not null references public.profiles(id) on delete cascade,
  audio_id         uuid not null references public.audio_assets(id) on delete cascade,
  position_seconds numeric not null default 0,
  updated_at       timestamptz not null default now(),
  primary key (user_id, audio_id)
);

create table public.listen_events (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  audio_id    uuid not null references public.audio_assets(id) on delete cascade,
  device_id   text,
  created_at  timestamptz not null default now()
);
create index on public.listen_events (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- L'Écoute : un fil privé par membre avec le guide
-- ---------------------------------------------------------------------
create table public.ecoute_messages (
  id               uuid primary key default gen_random_uuid(),
  member_id        uuid not null references public.profiles(id) on delete cascade,
  sender_id        uuid references public.profiles(id) on delete set null,
  from_guide       boolean not null default false,
  body             text not null default '',
  audio_path       text,                -- bucket privé "voice"
  duration_seconds int check (duration_seconds is null or duration_seconds <= 185),
  read_at          timestamptz,
  created_at       timestamptz not null default now(),
  check (body <> '' or audio_path is not null)
);
create index on public.ecoute_messages (member_id, created_at);

-- ---------------------------------------------------------------------
-- Le Cercle
-- ---------------------------------------------------------------------
create table public.posts (
  id          uuid primary key default gen_random_uuid(),
  author_id   uuid references public.profiles(id) on delete cascade,  -- RGPD : supprimé avec le compte
  kind        public.post_kind not null default 'publication',
  status      public.post_status not null default 'publie',
  title       text,
  body        text not null default '',
  live_url    text,
  live_at     timestamptz,
  created_at  timestamptz not null default now(),
  published_at timestamptz
);
create index on public.posts (status, created_at desc);

create table public.post_reactions (
  post_id    uuid not null references public.posts(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  emoji      text not null check (emoji in ('🙏', '🤍', '🌿', '✨')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id, emoji)
);

create table public.post_comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts(id) on delete cascade,
  author_id  uuid references public.profiles(id) on delete cascade,
  body       text not null check (length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index on public.post_comments (post_id, created_at);

-- ---------------------------------------------------------------------
-- Notifications Web Push
-- ---------------------------------------------------------------------
create table public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- updated_at automatique
-- ---------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger trg_profiles_touch  before update on public.profiles        for each row execute function public.touch_updated_at();
create trigger trg_contents_touch  before update on public.contents        for each row execute function public.touch_updated_at();
create trigger trg_schedule_touch  before update on public.daily_schedule  for each row execute function public.touch_updated_at();
create trigger trg_journal_touch   before update on public.journal_entries for each row execute function public.touch_updated_at();
