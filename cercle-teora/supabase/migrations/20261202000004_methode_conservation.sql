-- =====================================================================
-- Thèmes de la méthode Makuku Matato + conservation des données (3 ans)
-- =====================================================================

-- Les thèmes peuvent porter une description (rédigée par le guide) et être
-- marqués comme termes de la méthode, présentés sur la page « La méthode ».
alter table public.themes
  add column description text not null default '',
  add column is_method   boolean not null default false;

-- Termes de marque, toujours écrits exactement ainsi.
insert into public.themes (name, position, is_method) values
  ('Mwelo Ntangu',   0, true),
  ('Mwelo mu Ntima', 1, true),
  ('Mwelo Laka',     2, true),
  ('Mwelo Mbunzu',   3, true),
  ('Sambila',        4, true)
on conflict (name) do update set is_method = true;

-- Conservation : membres dont l'accès est terminé depuis plus de 3 ans
-- et qui ne se sont pas reconnectés depuis 3 ans. Le guide confirme
-- la suppression (fonction purge-member) depuis son espace.
create or replace function public.guide_members_to_purge()
returns table (member_id uuid, display_name text, email text, access_ends_at date, last_sign_in_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.display_name, p.email, p.access_ends_at, u.last_sign_in_at
    from public.profiles p
    join auth.users u on u.id = p.id
   where public.is_guide()
     and p.role = 'member'
     and p.access_ends_at is not null
     and p.access_ends_at < public.teora_today() - interval '3 years'
     and coalesce(u.last_sign_in_at, p.created_at) < now() - interval '3 years'
   order by p.access_ends_at
$$;

revoke execute on function public.guide_members_to_purge() from anon, public;
grant execute on function public.guide_members_to_purge() to authenticated;
