-- =====================================================================
-- Durcissement (audit de sécurité avant ouverture)
--   • search_path figé sur les fonctions qui ne l'avaient pas
--   • extension pg_net déplacée hors du schéma public
-- =====================================================================

alter function public.teora_today()      set search_path = public, pg_temp;
alter function public.touch_updated_at() set search_path = public, pg_temp;
alter function public.protect_profile()  set search_path = public, pg_temp;

-- pg_net ne se déplace pas : on la recrée dans « extensions ».
-- Ses fonctions restent dans le schéma « net » (net.http_post), la tâche du soir n'est pas touchée.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_net' and extnamespace = 'public'::regnamespace) then
    drop extension pg_net;
    create extension pg_net with schema extensions;
  end if;
end $$;
