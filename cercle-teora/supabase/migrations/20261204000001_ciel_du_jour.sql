-- =====================================================================
-- Le ciel du jour : horoscope Ki-Tuni
--   • Modèle « Mvila » : le membre choisit son Mvila (signe solaire) ;
--     un message par Mvila et par jour, écrit à partir du ciel du jour.
--   • Modèle « natal » : le membre confie sa date, son heure et son lieu
--     de naissance ; son message compare le ciel du jour à son thème
--     natal (transits). Données personnelles : consentement explicite.
-- Calculs : moteur KI-NTUNI (Swiss Ephemeris). Rédaction : Claude, à
-- partir des cours Ki-Tuni uniquement. TEORA relit et publie.
-- =====================================================================

-- Choix du membre
alter table public.profiles
  add column ciel_mode text not null default 'aucun' check (ciel_mode in ('aucun', 'mvila', 'natal')),
  add column mvila text check (mvila is null or mvila in (
    'aries','taurus','gemini','cancer','leo','virgo','libra','scorpio','sagittarius','capricorn','aquarius','pisces'));

-- Données de naissance (modèle natal) — strictement personnelles
create table public.birth_data (
  user_id        uuid primary key references public.profiles(id) on delete cascade,
  birth_date     date not null,
  birth_time     time,                         -- null = heure inconnue
  place_label    text not null,
  latitude       double precision not null check (latitude between -90 and 90),
  longitude      double precision not null check (longitude between -180 and 180),
  tz_name        text,
  utc_datetime   timestamptz,                  -- calculé par le moteur (fuseau historique)
  consent_at     timestamptz not null,         -- accord explicite du membre
  updated_at     timestamptz not null default now()
);

-- Thème natal calculé (écrit uniquement par la fonction serveur)
create table public.natal_charts (
  user_id     uuid primary key references public.profiles(id) on delete cascade,
  chart       jsonb not null,
  computed_at timestamptz not null default now()
);

-- Ciel du jour (positions des astres, calculées pour la Martinique)
create table public.daily_sky (
  day         date primary key,
  sky         jsonb not null,
  computed_at timestamptz not null default now()
);

-- Messages par Mvila (12 par jour)
create table public.horoscope_mvila (
  day          date not null,
  mvila        text not null check (mvila in (
    'aries','taurus','gemini','cancer','leo','virgo','libra','scorpio','sagittarius','capricorn','aquarius','pisces')),
  body         text not null default '',
  sources      jsonb not null default '[]',
  status       text not null default 'brouillon' check (status in ('brouillon', 'publie')),
  generated_at timestamptz not null default now(),
  published_at timestamptz,
  primary key (day, mvila)
);

-- Messages personnels (modèle natal)
create table public.horoscope_personnel (
  user_id      uuid not null references public.profiles(id) on delete cascade,
  day          date not null,
  body         text not null default '',
  sources      jsonb not null default '[]',
  transits     jsonb not null default '[]',
  status       text not null default 'brouillon' check (status in ('brouillon', 'publie')),
  generated_at timestamptz not null default now(),
  published_at timestamptz,
  primary key (user_id, day)
);

-- Réglages de TEORA (une seule ligne)
create table public.horoscope_settings (
  id                   int primary key default 1 check (id = 1),
  enabled              boolean not null default false,  -- rédaction automatique active
  auto_publish_mvila   boolean not null default false,  -- sinon TEORA relit les 12 messages
  auto_publish_natal   boolean not null default true,   -- messages personnels publiés d'office
  style_examples       text not null default '',        -- exemples écrits par TEORA
  consignes            text not null default '',        -- consignes supplémentaires
  updated_at           timestamptz not null default now()
);
insert into public.horoscope_settings (id) values (1);

create trigger trg_birth_touch    before update on public.birth_data         for each row execute function public.touch_updated_at();
create trigger trg_hsettings_touch before update on public.horoscope_settings for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Sécurité
-- ---------------------------------------------------------------------
alter table public.birth_data          enable row level security;
alter table public.natal_charts        enable row level security;
alter table public.daily_sky           enable row level security;
alter table public.horoscope_mvila     enable row level security;
alter table public.horoscope_personnel enable row level security;
alter table public.horoscope_settings  enable row level security;

-- Naissance : le membre gère la sienne ; TEORA peut la lire (accompagnement)
create policy birth_own    on public.birth_data for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and consent_at is not null);
create policy birth_guide  on public.birth_data for select to authenticated using (public.is_guide());

create policy natal_select on public.natal_charts for select to authenticated
  using (user_id = auth.uid() or public.is_guide());
create policy natal_delete on public.natal_charts for delete to authenticated using (user_id = auth.uid());

create policy sky_read     on public.daily_sky for select to authenticated
  using (public.is_guide() or (public.can_read() and day <= public.teora_today()));

create policy hm_guide     on public.horoscope_mvila for all to authenticated
  using (public.is_guide()) with check (public.is_guide());
create policy hm_read      on public.horoscope_mvila for select to authenticated
  using (public.can_read() and status = 'publie' and day <= public.teora_today());

create policy hp_guide     on public.horoscope_personnel for all to authenticated
  using (public.is_guide()) with check (public.is_guide());
create policy hp_read      on public.horoscope_personnel for select to authenticated
  using (user_id = auth.uid() and public.can_read() and status = 'publie' and day <= public.teora_today());

create policy hs_guide     on public.horoscope_settings for all to authenticated
  using (public.is_guide()) with check (public.is_guide());

-- Droits de base (la RLS filtre ensuite) ; écritures serveur pour les calculs
revoke all on public.birth_data, public.natal_charts, public.daily_sky, public.horoscope_mvila,
              public.horoscope_personnel, public.horoscope_settings from anon;
grant select, insert, update, delete on public.birth_data, public.horoscope_mvila,
              public.horoscope_personnel, public.horoscope_settings to authenticated;
grant select, delete on public.natal_charts to authenticated;
grant select on public.daily_sky to authenticated;
revoke insert, update on public.natal_charts from authenticated;
revoke insert, update, delete on public.daily_sky from authenticated;
grant all on public.birth_data, public.natal_charts, public.daily_sky, public.horoscope_mvila,
             public.horoscope_personnel, public.horoscope_settings to service_role;

-- Retirer ses données de naissance efface aussi le thème et les messages personnels
create or replace function public.forget_birth_data()
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from public.natal_charts where user_id = auth.uid();
  delete from public.horoscope_personnel where user_id = auth.uid();
  delete from public.birth_data where user_id = auth.uid();
  update public.profiles set ciel_mode = case when mvila is null then 'aucun' else 'mvila' end
   where id = auth.uid() and ciel_mode = 'natal';
end $$;
revoke execute on function public.forget_birth_data() from anon, public;
grant execute on function public.forget_birth_data() to authenticated;

-- Message du jour du membre connecté : personnel s'il existe, sinon celui de son Mvila
create or replace function public.mon_ciel_du_jour()
returns table (kind text, day date, mvila text, body text, sources jsonb)
language sql stable security invoker set search_path = public as $$
  with me as (select ciel_mode, mvila from public.profiles where id = auth.uid()),
  candidats as (
    select 'natal'::text as kind, h.day, null::text as mvila, h.body, h.sources, 1 as rang
      from public.horoscope_personnel h, me
     where me.ciel_mode = 'natal' and h.user_id = auth.uid() and h.day = public.teora_today() and h.status = 'publie'
    union all
    select 'mvila', m.day, m.mvila, m.body, m.sources, 2
      from public.horoscope_mvila m, me
     where me.ciel_mode <> 'aucun' and me.mvila is not null and m.mvila = me.mvila
       and m.day = public.teora_today() and m.status = 'publie')
  select kind, day, mvila, body, sources from candidats where public.can_read() order by rang limit 1
$$;
revoke execute on function public.mon_ciel_du_jour() from anon, public;
grant execute on function public.mon_ciel_du_jour() to authenticated;
