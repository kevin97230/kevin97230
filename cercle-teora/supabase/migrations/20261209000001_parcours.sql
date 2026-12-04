-- Parcours de méditation : des étapes de 7 jours, à faire chaque jour sans interruption.
--  · TEORA indique sur chaque méditation son numéro d'étape (contents.parcours_etape).
--  · Le membre commence quand il le décide ; chaque jour, l'écoute complète de la
--    méditation de son étape valide le jour.
--  · Après 7 jours validés, l'étape suivante s'ouvre le lendemain.
--  · Un jour manqué : le membre est prévenu que l'efficacité ne sera pas au rendez-vous
--    et choisit lui-même de recommencer l'étape au jour 1 ou de poursuivre.

alter table public.contents
  add column if not exists parcours_etape smallint check (parcours_etape between 1 and 12);
create index if not exists contents_parcours_idx on public.contents (parcours_etape) where parcours_etape is not null;

create table if not exists public.parcours (
  user_id        uuid primary key references public.profiles(id) on delete cascade,
  commence_le    date not null default public.teora_today(),
  etape          smallint not null default 1,
  etape_debut    date,               -- null : étape terminée, la suivante n'a pas encore commencé
  prochaine_des  date,               -- date à partir de laquelle l'étape suivante peut commencer
  manques_vus    date,               -- jours manqués acceptés (« poursuivre ») jusqu'à cette date incluse
  updated_at     timestamptz not null default now()
);

create table if not exists public.parcours_jours (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  day        date not null,
  etape      smallint not null,
  content_id uuid references public.contents(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

-- Historique des étapes (terminées, recommencées) pour le suivi par TEORA
create table if not exists public.parcours_evenements (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  day        date not null default public.teora_today(),
  etape      smallint not null,
  kind       text not null check (kind in ('commence', 'terminee', 'recommencee', 'poursuivie')),
  created_at timestamptz not null default now()
);
create index if not exists parcours_evenements_user_idx on public.parcours_evenements (user_id, created_at desc);

alter table public.parcours enable row level security;
alter table public.parcours_jours enable row level security;
alter table public.parcours_evenements enable row level security;
create policy parcours_read on public.parcours for select to authenticated using (user_id = auth.uid() or public.is_guide());
create policy parcours_jours_read on public.parcours_jours for select to authenticated using (user_id = auth.uid() or public.is_guide());
create policy parcours_evt_read on public.parcours_evenements for select to authenticated using (user_id = auth.uid() or public.is_guide());
-- Aucune écriture directe : uniquement via les fonctions ci-dessous
grant select on public.parcours, public.parcours_jours, public.parcours_evenements to authenticated;

-- Une méditation publiée existe-t-elle pour cette étape ?
create or replace function public.parcours_etape_dispo(p_etape int)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.contents
                  where parcours_etape = p_etape and published and kind = 'meditation')
$$;

-- Commencer le parcours, ou l'étape suivante quand elle est ouverte
create or replace function public.parcours_commencer()
returns void language plpgsql security definer set search_path = public as $$
declare
  v_today date := public.teora_today();
  p public.parcours;
begin
  if auth.uid() is null or not public.can_read() then raise exception 'Accès fermé'; end if;
  select * into p from public.parcours where user_id = auth.uid() for update;
  if not found then
    if not public.parcours_etape_dispo(1) then raise exception 'Le parcours n’est pas encore disponible'; end if;
    insert into public.parcours (user_id, commence_le, etape, etape_debut) values (auth.uid(), v_today, 1, v_today);
    insert into public.parcours_evenements (user_id, etape, kind) values (auth.uid(), 1, 'commence');
    return;
  end if;
  if p.etape_debut is not null then return; end if;  -- déjà en cours
  if p.prochaine_des is not null and v_today < p.prochaine_des then raise exception 'L’étape suivante s’ouvre demain'; end if;
  if not public.parcours_etape_dispo(p.etape) then raise exception 'Cette étape n’est pas encore disponible'; end if;
  update public.parcours set etape_debut = v_today, prochaine_des = null, manques_vus = null, updated_at = now()
   where user_id = auth.uid();
  insert into public.parcours_evenements (user_id, etape, kind) values (auth.uid(), p.etape, 'commence');
end $$;

-- Valider la méditation du jour (appelée quand l'audio arrive à la fin)
create or replace function public.parcours_valider(p_content_id uuid)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_today date := public.teora_today();
  p public.parcours;
  v_faits int;
begin
  if auth.uid() is null or not public.can_read() then raise exception 'Accès fermé'; end if;
  select * into p from public.parcours where user_id = auth.uid() for update;
  if not found or p.etape_debut is null or p.etape_debut > v_today then
    return json_build_object('valide', false);
  end if;
  if not exists (select 1 from public.contents
                  where id = p_content_id and published and kind = 'meditation' and parcours_etape = p.etape) then
    return json_build_object('valide', false);
  end if;

  insert into public.parcours_jours (user_id, day, etape, content_id)
  values (auth.uid(), v_today, p.etape, p_content_id)
  on conflict (user_id, day) do nothing;

  select count(*) into v_faits from public.parcours_jours
   where user_id = auth.uid() and etape = p.etape and day >= p.etape_debut;

  if v_faits >= 7 then
    insert into public.parcours_evenements (user_id, etape, kind) values (auth.uid(), p.etape, 'terminee');
    update public.parcours
       set etape = p.etape + 1, etape_debut = null, prochaine_des = v_today + 1, manques_vus = null, updated_at = now()
     where user_id = auth.uid();
    return json_build_object('valide', true, 'faits', v_faits, 'etape_terminee', true);
  end if;
  return json_build_object('valide', true, 'faits', v_faits, 'etape_terminee', false);
end $$;

-- Après un jour manqué : recommencer l'étape au jour 1
create or replace function public.parcours_recommencer()
returns void language plpgsql security definer set search_path = public as $$
declare
  v_today date := public.teora_today();
  p public.parcours;
begin
  if auth.uid() is null then raise exception 'Accès fermé'; end if;
  select * into p from public.parcours where user_id = auth.uid() for update;
  if not found or p.etape_debut is null then return; end if;
  -- Si la méditation d'aujourd'hui est déjà faite, elle compte comme jour 1
  update public.parcours set etape_debut = v_today, manques_vus = null, updated_at = now() where user_id = auth.uid();
  insert into public.parcours_evenements (user_id, etape, kind) values (auth.uid(), p.etape, 'recommencee');
end $$;

-- Après un jour manqué : poursuivre en connaissance de cause
create or replace function public.parcours_poursuivre()
returns void language plpgsql security definer set search_path = public as $$
declare
  p public.parcours;
begin
  if auth.uid() is null then raise exception 'Accès fermé'; end if;
  select * into p from public.parcours where user_id = auth.uid() for update;
  if not found or p.etape_debut is null then return; end if;
  update public.parcours set manques_vus = public.teora_today() - 1, updated_at = now() where user_id = auth.uid();
  insert into public.parcours_evenements (user_id, etape, kind) values (auth.uid(), p.etape, 'poursuivie');
end $$;

-- TEORA peut remettre à zéro le parcours d'un membre
create or replace function public.parcours_reinitialiser(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_guide() then raise exception 'Réservé à TEORA'; end if;
  delete from public.parcours_jours where user_id = p_user;
  delete from public.parcours_evenements where user_id = p_user;
  delete from public.parcours where user_id = p_user;
end $$;

revoke all on function public.parcours_etape_dispo(int) from public, anon;
revoke all on function public.parcours_commencer() from public, anon;
revoke all on function public.parcours_valider(uuid) from public, anon;
revoke all on function public.parcours_recommencer() from public, anon;
revoke all on function public.parcours_poursuivre() from public, anon;
revoke all on function public.parcours_reinitialiser(uuid) from public, anon;
grant execute on function public.parcours_etape_dispo(int) to authenticated;
grant execute on function public.parcours_commencer() to authenticated;
grant execute on function public.parcours_valider(uuid) to authenticated;
grant execute on function public.parcours_recommencer() to authenticated;
grant execute on function public.parcours_poursuivre() to authenticated;
grant execute on function public.parcours_reinitialiser(uuid) to authenticated;

-- L'audio d'une étape du parcours est accessible au membre qui a atteint cette étape,
-- même si la méditation n'est pas dans la Bibliothèque.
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
       and (c.in_library
            or exists (select 1 from public.daily_schedule s
                        where s.day <= public.teora_today()
                          and (s.morning_content_id = c.id or s.evening_content_id = c.id))
            or (c.parcours_etape is not null and exists (
                  select 1 from public.parcours p
                   where p.user_id = auth.uid() and p.etape >= c.parcours_etape)))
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

-- La méditation « Étape 1 · … » déjà publiée devient l'étape 1 du parcours
update public.contents set parcours_etape = 1
 where kind = 'meditation' and parcours_etape is null and title ~* '^\s*[ée]tape\s*1\y';
