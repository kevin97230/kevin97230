-- =====================================================================
-- Cercle TEORA — fonctions de sécurité, RPC et règles RLS strictes
-- Principe : tout est fermé par défaut. Un membre ne voit que ses
-- propres données ; seul le guide voit les fils d'écoute.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Fonctions d'aide (security definer pour éviter la récursion RLS)
-- ---------------------------------------------------------------------
create or replace function public.is_guide()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'guide')
$$;

-- Accès aux contenus : guide, ou membre actif, consentant, non expiré
create or replace function public.has_access()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and (
        p.role = 'guide'
        or (p.status = 'active'
            and p.consent_at is not null
            and (p.access_ends_at is null or p.access_ends_at >= public.teora_today()))
      )
  )
$$;

-- L'appareil (= la session Supabase en cours) fait partie des 2 autorisés
create or replace function public.device_ok()
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_guide() or exists (
    select 1 from public.device_sessions d
    where d.user_id = auth.uid()
      and d.session_id = nullif(auth.jwt() ->> 'session_id', '')::uuid
  )
$$;

create or replace function public.can_read()
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_access() and public.device_ok()
$$;

-- ---------------------------------------------------------------------
-- Création automatique du profil à l'invitation / inscription
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, coalesce(new.email, ''),
          coalesce(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Un membre ne peut pas modifier son rôle, son statut ni son accès
create or replace function public.protect_profile()
returns trigger language plpgsql as $$
begin
  if current_user = 'authenticated' and not public.is_guide() then
    if new.role is distinct from old.role
       or new.status is distinct from old.status
       or new.access_type is distinct from old.access_type
       or new.access_ends_at is distinct from old.access_ends_at
       or new.email is distinct from old.email
       or new.guide_note is distinct from old.guide_note
       or new.consent_at is distinct from old.consent_at
       or new.consent_version is distinct from old.consent_version then
      raise exception 'Modification non autorisée';
    end if;
  end if;
  return new;
end $$;

create trigger trg_protect_profile before update on public.profiles
  for each row execute function public.protect_profile();

-- ---------------------------------------------------------------------
-- RPC côté membre
-- ---------------------------------------------------------------------

-- Consentement RGPD explicite (active le compte invité)
create or replace function public.give_consent(p_version text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.profiles
     set consent_at = now(),
         consent_version = p_version,
         status = case when status = 'invited' then 'active'::member_status else status end
   where id = auth.uid();
end $$;

-- Enregistre l'appareil ; au-delà de 2, la session la plus ancienne est fermée
create or replace function public.register_device(p_device_id text, p_label text)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_uid     uuid := auth.uid();
  v_session uuid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
  v_evicted int := 0;
  r record;
begin
  if v_uid is null or v_session is null then
    raise exception 'Session invalide';
  end if;

  insert into public.device_sessions (user_id, device_id, session_id, label)
  values (v_uid, p_device_id, v_session, left(coalesce(p_label, ''), 120))
  on conflict (user_id, device_id)
  do update set session_id = excluded.session_id,
                label = excluded.label,
                last_seen_at = now();

  if public.is_guide() then
    return json_build_object('evicted', 0);
  end if;

  for r in
    select id, session_id from public.device_sessions
     where user_id = v_uid
     order by last_seen_at desc
     offset 2
  loop
    begin
      delete from auth.sessions where id = r.session_id;  -- révoque le refresh token
    exception when insufficient_privilege or undefined_table then
      null;  -- device_ok() bloque de toute façon l'ancien appareil
    end;
    delete from public.device_sessions where id = r.id;
    v_evicted := v_evicted + 1;
  end loop;

  return json_build_object('evicted', v_evicted);
end $$;

-- Battement de cœur : l'appareil est-il toujours autorisé ?
create or replace function public.touch_device(p_device_id text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if public.is_guide() then return true; end if;
  update public.device_sessions
     set last_seen_at = now()
   where user_id = auth.uid()
     and device_id = p_device_id
     and session_id = nullif(auth.jwt() ->> 'session_id', '')::uuid;
  return found;
end $$;

-- « J'ai pratiqué » / « J'ai fermé ma journée » (toujours à la date du jour)
create or replace function public.mark_practice(p_moment public.practice_moment)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.can_read() then raise exception 'Accès fermé'; end if;
  insert into public.practice_logs (user_id, day, moment)
  values (auth.uid(), public.teora_today(), p_moment)
  on conflict do nothing;
end $$;

-- La veillée : un nombre, jamais de noms
create or replace function public.veillee_count()
returns int language plpgsql stable security definer set search_path = public as $$
begin
  if not public.can_read() then return 0; end if;
  return (select count(distinct pl.user_id)::int
            from public.practice_logs pl
            join public.profiles p on p.id = pl.user_id and p.role = 'member'
           where pl.day = public.teora_today() and pl.moment = 'soir');
end $$;

-- Point de passage unique avant chaque écoute :
-- vérifie l'accès, journalise, et renvoie le chemin à signer.
-- (Filigrane futur : une version par membre est choisie si elle existe.)
create or replace function public.begin_listen(p_audio_id uuid, p_device_id text)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_path text;
  v_duration int;
begin
  if not public.can_read() then raise exception 'Accès fermé'; end if;

  if not public.is_guide() and not exists (
    select 1 from public.contents c
     where c.audio_id = p_audio_id and c.published
       and (c.in_library or exists (
             select 1 from public.daily_schedule s
              where s.day <= public.teora_today()
                and (s.morning_content_id = c.id or s.evening_content_id = c.id)))
  ) then
    raise exception 'Audio non disponible';
  end if;

  select coalesce(r.storage_path, a.storage_path), a.duration_seconds
    into v_path, v_duration
    from public.audio_assets a
    left join public.audio_renditions r on r.audio_id = a.id and r.user_id = auth.uid()
   where a.id = p_audio_id;

  if v_path is null then raise exception 'Audio introuvable'; end if;

  insert into public.listen_events (user_id, audio_id, device_id)
  values (auth.uid(), p_audio_id, left(p_device_id, 120));

  return json_build_object('path', v_path, 'duration', v_duration);
end $$;

-- Marquer un fil d'écoute comme lu
create or replace function public.mark_thread_read(p_member_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if public.is_guide() then
    update public.ecoute_messages set read_at = now()
     where member_id = p_member_id and not from_guide and read_at is null;
  elsif auth.uid() = p_member_id then
    update public.ecoute_messages set read_at = now()
     where member_id = p_member_id and from_guide and read_at is null;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- RPC côté guide
-- ---------------------------------------------------------------------
create or replace function public.guide_revoke_device(p_device_row uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_session uuid;
begin
  if not public.is_guide() then raise exception 'Réservé au guide'; end if;
  delete from public.device_sessions where id = p_device_row returning session_id into v_session;
  begin
    delete from auth.sessions where id = v_session;
  exception when insufficient_privilege or undefined_table then null;
  end;
end $$;

-- Vue d'ensemble des fils d'écoute (non lus en premier)
create or replace function public.guide_threads()
returns table (member_id uuid, display_name text, email text, last_at timestamptz,
               last_body text, unread int)
language sql stable security definer set search_path = public as $$
  select p.id, p.display_name, p.email,
         max(m.created_at),
         (array_agg(case when m.audio_path is not null and m.body = '' then '🎙 Message vocal' else m.body end
                    order by m.created_at desc))[1],
         count(*) filter (where not m.from_guide and m.read_at is null)::int
    from public.ecoute_messages m
    join public.profiles p on p.id = m.member_id
   where public.is_guide()
   group by p.id, p.display_name, p.email
   order by 6 desc, 4 desc
$$;

-- ---------------------------------------------------------------------
-- Activation RLS
-- ---------------------------------------------------------------------
alter table public.profiles           enable row level security;
alter table public.access_periods     enable row level security;
alter table public.billing_customers  enable row level security;
alter table public.device_sessions    enable row level security;
alter table public.themes             enable row level security;
alter table public.audio_assets       enable row level security;
alter table public.audio_renditions   enable row level security;
alter table public.contents           enable row level security;
alter table public.daily_schedule     enable row level security;
alter table public.journal_entries    enable row level security;
alter table public.practice_logs      enable row level security;
alter table public.playback_progress  enable row level security;
alter table public.listen_events      enable row level security;
alter table public.ecoute_messages    enable row level security;
alter table public.posts              enable row level security;
alter table public.post_reactions     enable row level security;
alter table public.post_comments      enable row level security;
alter table public.push_subscriptions enable row level security;

-- Le rôle anonyme n'a rien à faire sur ces tables
revoke all on all tables in schema public from anon;

-- Profils
create policy profiles_self_select  on public.profiles for select to authenticated using (id = auth.uid() or public.is_guide());
create policy profiles_self_update  on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_guide_update on public.profiles for update to authenticated using (public.is_guide()) with check (public.is_guide());

-- Accès et facturation
create policy access_periods_select on public.access_periods for select to authenticated using (user_id = auth.uid() or public.is_guide());
create policy access_periods_guide  on public.access_periods for all    to authenticated using (public.is_guide()) with check (public.is_guide());
create policy billing_select        on public.billing_customers for select to authenticated using (user_id = auth.uid() or public.is_guide());

-- Appareils (modifications uniquement via les RPC)
create policy devices_select on public.device_sessions for select to authenticated using (user_id = auth.uid() or public.is_guide());

-- Thèmes, audios, contenus, programme
create policy themes_read   on public.themes   for select to authenticated using (public.can_read());
create policy themes_guide  on public.themes   for all    to authenticated using (public.is_guide()) with check (public.is_guide());
create policy audio_read    on public.audio_assets for select to authenticated using (public.can_read());
create policy audio_guide   on public.audio_assets for all    to authenticated using (public.is_guide()) with check (public.is_guide());
create policy rend_guide    on public.audio_renditions for all to authenticated using (public.is_guide()) with check (public.is_guide());
create policy contents_read on public.contents for select to authenticated using (public.can_read() and published);
create policy contents_guide on public.contents for all   to authenticated using (public.is_guide()) with check (public.is_guide());
create policy schedule_read on public.daily_schedule for select to authenticated using (public.can_read() and day <= public.teora_today());
create policy schedule_guide on public.daily_schedule for all   to authenticated using (public.is_guide()) with check (public.is_guide());

-- Journal : strictement privé, le guide lui-même ne le lit pas
create policy journal_select on public.journal_entries for select to authenticated using (user_id = auth.uid());
create policy journal_insert on public.journal_entries for insert to authenticated with check (user_id = auth.uid() and public.can_read());
create policy journal_update on public.journal_entries for update to authenticated using (user_id = auth.uid() and public.can_read()) with check (user_id = auth.uid());
create policy journal_delete on public.journal_entries for delete to authenticated using (user_id = auth.uid());

-- Pratique (écriture via mark_practice)
create policy practice_select on public.practice_logs for select to authenticated using (user_id = auth.uid() or public.is_guide());

-- Reprise de lecture
create policy progress_own on public.playback_progress for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.can_read());

-- Journal des écoutes (écriture via begin_listen)
create policy listens_select on public.listen_events for select to authenticated using (user_id = auth.uid() or public.is_guide());

-- L'Écoute
create policy ecoute_select on public.ecoute_messages for select to authenticated
  using (member_id = auth.uid() or public.is_guide());
create policy ecoute_member_insert on public.ecoute_messages for insert to authenticated
  with check (member_id = auth.uid() and sender_id = auth.uid() and not from_guide
              and read_at is null and public.can_read());
create policy ecoute_guide_insert on public.ecoute_messages for insert to authenticated
  with check (public.is_guide() and from_guide and sender_id = auth.uid());
create policy ecoute_guide_update on public.ecoute_messages for update to authenticated
  using (public.is_guide()) with check (public.is_guide());
create policy ecoute_guide_delete on public.ecoute_messages for delete to authenticated
  using (public.is_guide());

-- Le Cercle
create policy posts_select on public.posts for select to authenticated
  using (public.is_guide() or (public.can_read() and (status = 'publie' or author_id = auth.uid())));
create policy posts_member_testimony on public.posts for insert to authenticated
  with check (author_id = auth.uid() and kind = 'temoignage' and status = 'en_attente'
              and published_at is null and public.can_read());
create policy posts_guide on public.posts for all to authenticated
  using (public.is_guide()) with check (public.is_guide());

create policy reactions_select on public.post_reactions for select to authenticated using (public.can_read());
create policy reactions_insert on public.post_reactions for insert to authenticated
  with check (user_id = auth.uid() and public.can_read()
              and exists (select 1 from public.posts p where p.id = post_id and p.status = 'publie'));
create policy reactions_delete on public.post_reactions for delete to authenticated using (user_id = auth.uid());

create policy comments_select on public.post_comments for select to authenticated
  using (public.can_read() and exists (select 1 from public.posts p where p.id = post_id and p.status = 'publie'));
create policy comments_insert on public.post_comments for insert to authenticated
  with check (author_id = auth.uid() and public.can_read()
              and exists (select 1 from public.posts p where p.id = post_id and p.status = 'publie'));
create policy comments_delete on public.post_comments for delete to authenticated
  using (author_id = auth.uid() or public.is_guide());

-- Notifications
create policy push_own on public.push_subscriptions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- Droits d'exécution des RPC
-- ---------------------------------------------------------------------
revoke execute on all functions in schema public from anon, public;
grant execute on function
  public.teora_today(), public.is_guide(), public.has_access(), public.device_ok(), public.can_read(),
  public.give_consent(text), public.register_device(text, text), public.touch_device(text),
  public.mark_practice(public.practice_moment), public.veillee_count(),
  public.begin_listen(uuid, text), public.mark_thread_read(uuid),
  public.guide_revoke_device(uuid), public.guide_threads()
to authenticated;

-- ---------------------------------------------------------------------
-- Temps réel (respecte la RLS)
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.ecoute_messages, public.post_comments;
  end if;
end $$;
