-- Tests « Mes phrases de méditation » : à lancer après stub-supabase.sql et les migrations.
-- psql -d test -f supabase/tests/stub-supabase.sql && for f in supabase/migrations/*.sql; do psql -d test -f $f; done && psql -d test -f supabase/tests/phrases.sql
\set ON_ERROR_STOP 1
insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','guide@x','{"display_name":"Guide"}'),
 ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','a@x','{"display_name":"A"}'),
 ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','b@x','{"display_name":"B"}');
update profiles set role='guide', status='active', consent_at=now() where email='guide@x';
update profiles set status='active', consent_at=now() where email in ('a@x','b@x');
insert into device_sessions(user_id, device_id, label, session_id) values
 ('11111111-1111-1111-1111-111111111111','dev-g','x','90000000-0000-0000-0000-000000000001'),
 ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','dev-a','x','a0000000-0000-0000-0000-000000000001'),
 ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','dev-b','x','b0000000-0000-0000-0000-000000000001');
-- A est à l'étape 2 en cours ; B a terminé l'étape 2 (étape 3)
insert into parcours(user_id, etape, etape_debut) values
 ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 2, teora_today()),
 ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 3, null);

create or replace function pg_temp.as_user(uid text, sid text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', uid, false);
  perform set_config('request.jwt.claims', json_build_object('sub',uid,'session_id',sid)::text, false);
end $$;
create or replace function pg_temp.attendu_erreur(q text) returns text language plpgsql as $$
begin
  execute q;
  return 'ÉCHEC : aucune erreur';
exception when others then
  return 'refusé ✓';
end $$;

-- ===== Membre A (étape 2 en cours)
select pg_temp.as_user('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','a0000000-0000-0000-0000-000000000001');
set role authenticated;
select 'A accompagnant ouvert = ' || phrases_accompagnant_ouvert();
select phrases_consentir();
select 'A accord enregistré = ' || (phrases_consent_at is not null) from profiles where id = auth.uid();
select 'A change son accord à la main', pg_temp.attendu_erreur($$update profiles set phrases_consent_at = null where id = auth.uid()$$);
insert into meditation_phrases(user_id, emotion, etats_esprit, reconnaissance, admission, declaration, abandon, gratitude)
values (auth.uid(), 'la peur', '{"on va me laisser"}', 'C''est la peur.', 'Je fais semblant.', 'J''ai été dans la peur.', 'Je te remets cette peur.', 'Merci.');
select 'A voit sa fiche = ' || count(*) from meditation_phrases;
update meditation_phrases set declaration = 'J''ai été dans la peur toute ma vie.' where user_id = auth.uid();
select 'A fiche pour B', pg_temp.attendu_erreur($$insert into meditation_phrases(user_id, emotion, reconnaissance, admission, declaration, abandon, gratitude) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','x','x','x','x','x','x')$$);
select 'A semaine 3', pg_temp.attendu_erreur($$insert into meditation_phrases(user_id, programme_week, emotion, reconnaissance, admission, declaration, abandon, gratitude) values (auth.uid(),3,'x','x','x','x','x','x')$$);
select 'A compteur', pg_temp.attendu_erreur($$select accompagnant_compter(auth.uid(), 20)$$);
select 'A lit le prompt = ' || count(*) from accompagnant_reglages;
reset role;

-- ===== Membre B (étape 2 terminée) : accompagnant fermé, ne voit pas la fiche de A
select pg_temp.as_user('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','b0000000-0000-0000-0000-000000000001');
set role authenticated;
select 'B accompagnant ouvert = ' || phrases_accompagnant_ouvert();
select 'B voit fiche de A = ' || count(*) from meditation_phrases;
update meditation_phrases set emotion = 'piraté';
delete from meditation_phrases;
reset role;
select 'Fiche de A intacte = ' || (emotion = 'la peur') from meditation_phrases where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

-- ===== TEORA : accompagnant ouvert pour tester, lit et modifie le prompt, ne lit pas les fiches
select pg_temp.as_user('11111111-1111-1111-1111-111111111111','90000000-0000-0000-0000-000000000001');
set role authenticated;
select 'Guide accompagnant ouvert = ' || phrases_accompagnant_ouvert();
select 'Guide voit fiches = ' || count(*) from meditation_phrases;
update accompagnant_reglages set prompt = prompt || ' ' where id = 1;
select 'Guide lit le prompt = ' || count(*) from accompagnant_reglages;
reset role;

-- ===== Limite de messages (service_role)
select 'Compteur : ' || string_agg(accompagnant_compter('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 3)::text, ',') from generate_series(1,4);

-- ===== Suppression par A
select pg_temp.as_user('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','a0000000-0000-0000-0000-000000000001');
set role authenticated;
delete from meditation_phrases where user_id = auth.uid();
select 'A après suppression = ' || count(*) from meditation_phrases;
reset role;

-- ===== Ouverture dès la fin de l'étape 1 (étape 2 pas encore commencée), fermée en étape 1
update parcours set etape = 2, etape_debut = null, prochaine_des = teora_today() + 1 where user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select pg_temp.as_user('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','b0000000-0000-0000-0000-000000000001');
set role authenticated;
select 'B fin étape 1 (attente) ouvert = ' || phrases_accompagnant_ouvert();
reset role;
update parcours set etape = 1, etape_debut = teora_today(), prochaine_des = null where user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
set role authenticated;
select 'B en étape 1 ouvert = ' || phrases_accompagnant_ouvert();
reset role;
