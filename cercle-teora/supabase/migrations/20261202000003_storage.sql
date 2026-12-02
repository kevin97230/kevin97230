-- =====================================================================
-- Cercle TEORA — stockage privé
--  • "audio" : méditations, poésies lues, rituels. Jamais de lien public :
--    seuls des liens signés de courte durée, générés par la fonction
--    audio-url après vérification de l'accès.
--  • "voice" : vocaux de L'Écoute, rangés par membre : {member_id}/fichier
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('audio', 'audio', false, 314572800,  -- 300 Mo (≈ 50 min en bonne qualité)
   array['audio/mpeg','audio/mp4','audio/x-m4a','audio/aac','audio/wav','audio/x-wav','audio/ogg','audio/webm']),
  ('voice', 'voice', false, 10485760,   -- 10 Mo (3 min de voix)
   array['audio/webm','audio/mp4','audio/ogg','audio/mpeg','audio/x-m4a','audio/aac'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Bucket audio : seul le guide dépose et gère. Aucune lecture directe
-- par les membres (la signature se fait côté serveur avec la clé de service).
create policy "audio_guide_all" on storage.objects for all to authenticated
  using (bucket_id = 'audio' and public.is_guide())
  with check (bucket_id = 'audio' and public.is_guide());

-- Bucket voice : chaque membre n'accède qu'à son propre dossier.
create policy "voice_member_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'voice'
              and (storage.foldername(name))[1] = auth.uid()::text
              and public.can_read());
create policy "voice_member_select" on storage.objects for select to authenticated
  using (bucket_id = 'voice' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "voice_guide_all" on storage.objects for all to authenticated
  using (bucket_id = 'voice' and public.is_guide())
  with check (bucket_id = 'voice' and public.is_guide());
