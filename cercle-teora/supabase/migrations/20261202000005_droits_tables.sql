-- =====================================================================
-- Droits de base sur les tables
-- Les projets Supabase récents n'ouvrent plus automatiquement les tables
-- du schéma public aux rôles de l'API. On les accorde explicitement :
--   • authenticated : lecture/écriture, filtrées ligne par ligne par la RLS
--     (activée sur toutes les tables, voir 20261202000002_security.sql) ;
--   • service_role  : fonctions serveur (invitation, export, notifications…) ;
--   • anon          : rien (aucune donnée accessible sans connexion).
-- Les droits d'exécution des fonctions restent ceux de la migration 2.
-- =====================================================================

grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant execute on all functions in schema public to service_role;

-- Tables créées plus tard : mêmes droits, toujours sous RLS
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to authenticated, service_role;

-- Sécurité : anon reste fermé
revoke all on all tables in schema public from anon;
