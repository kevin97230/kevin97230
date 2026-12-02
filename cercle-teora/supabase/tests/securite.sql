-- Tests d'isolation RLS : à lancer après stub-supabase.sql et les migrations.
-- psql -d test -f supabase/tests/stub-supabase.sql && for f in supabase/migrations/*.sql; do psql -d test -f $f; done && psql -d test -f supabase/tests/securite.sql
\set ON_ERROR_STOP 1
insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','guide@x','{"display_name":"Guide"}'),
 ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','a@x','{"display_name":"A"}'),
 ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','b@x','{"display_name":"B"}');
update profiles set role='guide', status='active', consent_at=now() where email='guide@x';
update profiles set status='active', consent_at=now() where email in ('a@x','b@x');
insert into audio_assets(id,storage_path,title) values ('cccccccc-cccc-cccc-cccc-cccccccccccc','rituels/x.mp3','Rituel');
insert into contents(id,kind,title,audio_id) values ('dddddddd-dddd-dddd-dddd-dddddddddddd','rituel','Rituel','cccccccc-cccc-cccc-cccc-cccccccccccc');
insert into daily_schedule(day,question,evening_content_id) values (teora_today(),'Q du jour','dddddddd-dddd-dddd-dddd-dddddddddddd'),(teora_today()+1,'Q demain',null);

create or replace function pg_temp.as_user(uid text, sid text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', uid, false);
  perform set_config('request.jwt.claims', json_build_object('sub',uid,'session_id',sid)::text, false);
end $$;

-- ===== Membre A, sans appareil enregistré : aucun contenu
select pg_temp.as_user('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','a0000000-0000-0000-0000-000000000001');
set role authenticated;
select 'A sans appareil voit contenus = ' || count(*) from contents;
select register_device('dev-a1','iPhone');
select 'A avec appareil voit contenus = ' || count(*) from contents;
select 'A voit programme (pas demain) = ' || count(*) from daily_schedule;
select mark_practice('soir');
insert into journal_entries(user_id,day,question,answer) values (auth.uid(), teora_today(),'Q','secret de A');
insert into ecoute_messages(member_id,sender_id,body) values (auth.uid(),auth.uid(),'Bonjour guide');
select begin_listen('cccccccc-cccc-cccc-cccc-cccccccccccc','dev-a1')->>'path' as chemin;
insert into posts(author_id,kind,status,body) values (auth.uid(),'temoignage','en_attente','Mon témoignage');
-- tentative de s'auto-promouvoir
do $$ begin update profiles set role='guide' where id=auth.uid(); raise exception 'FAIL promotion'; exception when others then if sqlerrm like 'FAIL%' then raise; end if; raise notice 'OK promotion refusée'; end $$;
-- tentative de publier directement
do $$ begin insert into posts(author_id,kind,status,body) values (auth.uid(),'publication','publie','x'); raise exception 'FAIL publication'; exception when others then if sqlerrm like 'FAIL%' then raise; end if; raise notice 'OK publication refusée'; end $$;
reset role;

-- ===== Membre B : ne voit rien de A
select pg_temp.as_user('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','b0000000-0000-0000-0000-000000000001');
set role authenticated;
select register_device('dev-b1','Android');
select 'B voit journal de A = ' || count(*) from journal_entries;
select 'B voit écoute de A = ' || count(*) from ecoute_messages;
select 'B voit témoignage en attente = ' || count(*) from posts;
select 'B voit profils = ' || count(*) from profiles;
select 'B voit pratique de A = ' || count(*) from practice_logs;
select 'Veillée vue par B = ' || veillee_count();
-- B tente d'écrire dans le fil de A
do $$ begin insert into ecoute_messages(member_id,sender_id,body) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',auth.uid(),'x'); raise exception 'FAIL'; exception when others then if sqlerrm like 'FAIL%' then raise; end if; raise notice 'OK B ne peut pas écrire chez A'; end $$;
-- B tente d'uploader dans le dossier vocal de A
do $$ begin insert into storage.objects(bucket_id,name) values ('voice','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/x.webm'); raise exception 'FAIL'; exception when others then if sqlerrm like 'FAIL%' then raise; end if; raise notice 'OK B ne peut pas déposer chez A'; end $$;
insert into storage.objects(bucket_id,name) values ('voice','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb/v.webm');
do $$ begin insert into storage.objects(bucket_id,name) values ('audio','x.mp3'); raise exception 'FAIL'; exception when others then if sqlerrm like 'FAIL%' then raise; end if; raise notice 'OK B ne peut pas déposer d''audio'; end $$;
reset role;

-- ===== Limite de 2 appareils pour A
insert into auth.sessions values ('a0000000-0000-0000-0000-000000000001','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),('a0000000-0000-0000-0000-000000000002','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),('a0000000-0000-0000-0000-000000000003','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
select pg_temp.as_user('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','a0000000-0000-0000-0000-000000000002');
set role authenticated; select pg_sleep(0.01); select register_device('dev-a2','iPad'); reset role;
select pg_temp.as_user('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','a0000000-0000-0000-0000-000000000003');
set role authenticated; select pg_sleep(0.01); select 'A 3e appareil : ' || register_device('dev-a3','Mac')::text; reset role;
select 'Appareils de A = ' || string_agg(device_id, ',' order by device_id) from device_sessions where user_id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
select 'Session auth du 1er appareil encore là = ' || count(*) from auth.sessions where id='a0000000-0000-0000-0000-000000000001';
select pg_temp.as_user('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','a0000000-0000-0000-0000-000000000001');
set role authenticated;
select 'Ancien appareil voit contenus = ' || count(*) from contents;
select 'Ancien appareil touch_device = ' || touch_device('dev-a1');
reset role;

-- ===== Accès expiré pour B
update profiles set access_ends_at = teora_today()-1 where email='b@x';
select pg_temp.as_user('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','b0000000-0000-0000-0000-000000000001');
set role authenticated;
select 'B expiré voit contenus = ' || count(*) from contents;
select 'B expiré voit son profil = ' || count(*) from profiles;
do $$ begin perform begin_listen('cccccccc-cccc-cccc-cccc-cccccccccccc','dev-b1'); raise exception 'FAIL'; exception when others then if sqlerrm like 'FAIL%' then raise; end if; raise notice 'OK écoute refusée à B expiré'; end $$;
reset role;

-- ===== Guide
select pg_temp.as_user('11111111-1111-1111-1111-111111111111','90000000-0000-0000-0000-000000000001');
set role authenticated;
select 'Guide voit journal de A = ' || count(*) from journal_entries;
select 'Guide voit écoute = ' || count(*) from ecoute_messages;
select 'Guide voit pratique = ' || count(*) from practice_logs;
select 'Guide voit écoutes audio = ' || count(*) from listen_events;
select member_id, unread from guide_threads();
update posts set status='publie', published_at=now() where kind='temoignage';
reset role;
