-- Présence des membres : qui est en ligne, et temps passé dans l'appli par jour.
-- L'appli envoie un signal toutes les minutes tant qu'elle est ouverte et visible.
create table if not exists public.member_activity (
  user_id   uuid not null references public.profiles(id) on delete cascade,
  day       date not null,
  seconds   int  not null default 0,
  last_ping timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.member_activity enable row level security;
create policy activity_read on public.member_activity for select to authenticated
  using (user_id = auth.uid() or public.is_guide());
-- Aucune écriture directe : uniquement via presence_ping()

create or replace function public.presence_ping()
returns void language plpgsql security definer set search_path = public as $$
declare
  v_day date := public.teora_today();
  v_prev timestamptz;
begin
  if auth.uid() is null or public.is_guide() then return; end if;
  -- dernier signal, tous jours confondus (une session peut passer minuit)
  select max(last_ping) into v_prev from public.member_activity where user_id = auth.uid();
  insert into public.member_activity (user_id, day, seconds, last_ping)
  values (auth.uid(), v_day, 0, now())
  on conflict (user_id, day) do update
     set seconds = public.member_activity.seconds
           + case when v_prev is not null and now() - v_prev <= interval '150 seconds'
                  then least(extract(epoch from now() - v_prev)::int, 150) else 0 end,
         last_ping = now();
  -- On ne garde qu'un an d'historique
  delete from public.member_activity where user_id = auth.uid() and day < v_day - 365;
end $$;

revoke all on function public.presence_ping() from public, anon;
grant execute on function public.presence_ping() to authenticated;
grant select on public.member_activity to authenticated;
