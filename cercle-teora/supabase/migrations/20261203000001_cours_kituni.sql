-- =====================================================================
-- Cours Ki-Tuni : base de connaissances du guide
--   • Le texte des cours est importé page par page depuis le dépôt privé
--     ki-ntuni (scripts/import-kituni.mjs). Il n'est JAMAIS versionné ici,
--     ce dépôt étant public.
--   • Lecture réservée au guide (et aux fonctions serveur). Les membres
--     n'y ont aucun accès : ils ne voient que ce que le guide publie.
--   • Recherche en français, insensible aux accents et aux traits d'union
--     (« Mpina-Nza » = « Mpinanza »), plus similarité pour les variantes.
-- =====================================================================

create schema if not exists extensions;
create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm  with schema extensions;
grant usage on schema extensions to authenticated, service_role;

create or replace function public.ki_norm(t text) returns text
language sql immutable strict parallel safe set search_path = '' as $$
  select lower(regexp_replace(extensions.unaccent('extensions.unaccent'::regdictionary, t),
                              '([[:alnum:]])-([[:alnum:]])', '\1\2', 'g'))
$$;

-- Un cours (un PDF d'origine)
create table public.kituni_courses (
  id           uuid primary key default gen_random_uuid(),
  file_name    text not null unique,      -- ex. « 04 - Les Mpina-Nza.pdf »
  title        text not null,             -- titre affiché
  origin_title text,                      -- nom du fichier d'origine, pour citer
  scanned      boolean not null default false, -- diapositives scannées : texte OCR imparfait
  page_count   int not null default 0,
  position     int not null default 0,
  imported_at  timestamptz not null default now()
);

-- Une page de cours (unité de citation : cours + page)
create table public.kituni_pages (
  id        uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.kituni_courses(id) on delete cascade,
  page      int  not null check (page > 0),
  content   text not null check (length(content) > 0),
  norm      text generated always as (public.ki_norm(content)) stored,
  tsv       tsvector generated always as (to_tsvector('french', public.ki_norm(content))) stored,
  unique (course_id, page)
);
create index kituni_pages_tsv_idx  on public.kituni_pages using gin (tsv);
create index kituni_pages_trgm_idx on public.kituni_pages using gin (norm extensions.gin_trgm_ops);

-- Correspondances vérifiées (signes ↔ Mvila, astres ↔ Mpinanza, axes…), chacune sourcée
create table public.kituni_reference (
  key         text primary key,           -- ex. « mvila », « mpinanza »
  data        jsonb not null,
  imported_at timestamptz not null default now()
);

alter table public.kituni_courses   enable row level security;
alter table public.kituni_pages     enable row level security;
alter table public.kituni_reference enable row level security;

create policy kituni_courses_guide   on public.kituni_courses   for select to authenticated using (public.is_guide());
create policy kituni_pages_guide     on public.kituni_pages     for select to authenticated using (public.is_guide());
create policy kituni_reference_guide on public.kituni_reference for select to authenticated using (public.is_guide());

-- Lecture seule pour le guide ; l'import passe par le rôle de service
revoke all on public.kituni_courses, public.kituni_pages, public.kituni_reference from anon, authenticated;
grant select on public.kituni_courses, public.kituni_pages, public.kituni_reference to authenticated;
grant all    on public.kituni_courses, public.kituni_pages, public.kituni_reference to service_role;

-- Recherche dans les cours (le guide uniquement, via la RLS)
create or replace function public.search_kituni(q text, k int default 10)
returns table (course_id uuid, course_title text, origin_title text, scanned boolean,
               page int, content text, score real)
language sql stable security invoker set search_path = public, extensions as $$
  with query as (
    select websearch_to_tsquery('french', public.ki_norm(q)) as tsq, public.ki_norm(q) as nq
  )
  select c.id, c.title, c.origin_title, c.scanned, p.page, p.content,
         (ts_rank(p.tsv, query.tsq) + 0.5 * word_similarity(query.nq, p.norm))::real
  from public.kituni_pages p
  join public.kituni_courses c on c.id = p.course_id
  cross join query
  where length(trim(coalesce(q, ''))) >= 2
    and (p.tsv @@ query.tsq or query.nq <% p.norm)
  order by 7 desc, c.position, p.page
  limit least(greatest(coalesce(k, 10), 1), 30)
$$;

revoke execute on function public.search_kituni(text, int) from anon, public;
revoke execute on function public.ki_norm(text) from anon, public;
grant execute on function public.search_kituni(text, int), public.ki_norm(text) to authenticated, service_role;
