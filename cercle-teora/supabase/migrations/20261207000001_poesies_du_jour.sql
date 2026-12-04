-- Poésies du jour : un poème d'auteur (domaine public) le matin, un le soir, choisis d'après le ciel du jour.
alter table public.contents
  add column if not exists generated_day  date,
  add column if not exists generated_slot public.practice_moment;
create unique index if not exists contents_generated_uniq
  on public.contents (generated_day, generated_slot) where generated_day is not null;

alter table public.horoscope_settings
  add column if not exists poesies_enabled       boolean not null default true,
  add column if not exists auto_publish_poesies  boolean not null default false;
