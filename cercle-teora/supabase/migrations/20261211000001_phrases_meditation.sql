-- « Mes phrases de méditation » (semaine 2 du parcours)
--  · Pendant l'étape 2 du parcours, un accompagnant (Claude) aide le membre à préparer
--    ses cinq phrases. La conversation n'est jamais enregistrée : seule la fiche validée
--    par le membre est conservée.
--  · La fiche est strictement personnelle : ni les autres membres ni TEORA ne la lisent.
--  · Après l'étape 2, l'accompagnant est fermé ; la fiche et le mode méditation restent.

create table if not exists public.meditation_phrases (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles(id) on delete cascade,
  programme_week  smallint not null default 2 check (programme_week = 2),
  emotion         text not null check (char_length(emotion) between 1 and 200),
  etats_esprit    text[] not null default '{}' check (cardinality(etats_esprit) <= 5),
  reconnaissance  text not null check (char_length(reconnaissance) between 1 and 600),
  admission       text not null check (char_length(admission) between 1 and 600),
  declaration     text not null check (char_length(declaration) between 1 and 600),
  abandon         text not null check (char_length(abandon) between 1 and 600),
  gratitude       text not null check (char_length(gratitude) between 1 and 600),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (user_id, programme_week)
);

create trigger trg_meditation_phrases_touch before update on public.meditation_phrases
  for each row execute function public.touch_updated_at();

alter table public.meditation_phrases enable row level security;
-- Uniquement le membre lui-même (TEORA non plus : contenu intime)
create policy phrases_select on public.meditation_phrases for select to authenticated
  using (user_id = auth.uid());
create policy phrases_insert on public.meditation_phrases for insert to authenticated
  with check (user_id = auth.uid() and public.can_read());
create policy phrases_update on public.meditation_phrases for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy phrases_delete on public.meditation_phrases for delete to authenticated
  using (user_id = auth.uid());
grant select, insert, update, delete on public.meditation_phrases to authenticated;

-- Accord du membre avant la première utilisation
alter table public.profiles add column if not exists phrases_consent_at timestamptz;

create or replace function public.protect_profile()
returns trigger language plpgsql as $$
begin
  if current_user = 'authenticated' and not public.is_guide() then
    if new.role is distinct from old.role
       or new.status is distinct from old.status
       or new.access_type is distinct from old.access_type
       or new.access_ends_at is distinct from old.access_ends_at
       or new.email is distinct from old.email
       or new.guide_note is distinct from old.guide_note
       or new.consent_at is distinct from old.consent_at
       or new.consent_version is distinct from old.consent_version
       or new.phrases_consent_at is distinct from old.phrases_consent_at then
      raise exception 'Modification non autorisée';
    end if;
  end if;
  return new;
end $$;

create or replace function public.phrases_consentir()
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Accès fermé'; end if;
  update public.profiles set phrases_consent_at = now() where id = auth.uid();
end $$;

-- L'accompagnant est-il ouvert pour ce membre ? (étape 2 du parcours en cours ; TEORA toujours, pour tester)
create or replace function public.phrases_accompagnant_ouvert()
returns boolean language sql stable security definer set search_path = public as $$
  select public.can_read() and (
    public.is_guide()
    or exists (select 1 from public.parcours p
                where p.user_id = auth.uid() and p.etape = 2 and p.etape_debut is not null)
  )
$$;

-- Le prompt de l'accompagnant, modifiable par TEORA dans son espace
create table if not exists public.accompagnant_reglages (
  id          smallint primary key default 1 check (id = 1),
  prompt      text not null,
  updated_at  timestamptz not null default now()
);
alter table public.accompagnant_reglages enable row level security;
create policy accompagnant_reglages_guide on public.accompagnant_reglages for all to authenticated
  using (public.is_guide()) with check (public.is_guide());
grant select, update on public.accompagnant_reglages to authenticated;

-- Nombre de messages envoyés à l'accompagnant, par membre et par jour (aucun contenu)
create table if not exists public.accompagnant_usage (
  user_id   uuid not null references public.profiles(id) on delete cascade,
  day       date not null default public.teora_today(),
  messages  int not null default 0,
  primary key (user_id, day)
);
alter table public.accompagnant_usage enable row level security;
create policy accompagnant_usage_read on public.accompagnant_usage for select to authenticated
  using (user_id = auth.uid() or public.is_guide());
grant select on public.accompagnant_usage to authenticated;

-- Compte un message ; renvoie le nombre restant après celui-ci, ou -1 si la limite est atteinte.
-- Appelée uniquement par la fonction serveur (service_role).
create or replace function public.accompagnant_compter(p_user uuid, p_max int)
returns int language plpgsql security definer set search_path = public as $$
declare
  v int;
begin
  insert into public.accompagnant_usage (user_id, day, messages)
  values (p_user, public.teora_today(), 1)
  on conflict (user_id, day) do update set messages = public.accompagnant_usage.messages + 1
  where public.accompagnant_usage.messages < p_max
  returning messages into v;
  if v is null then return -1; end if;
  return p_max - v;
end $$;

revoke all on function public.phrases_consentir() from public, anon;
revoke all on function public.phrases_accompagnant_ouvert() from public, anon;
revoke all on function public.accompagnant_compter(uuid, int) from public, anon, authenticated;
grant execute on function public.phrases_consentir() to authenticated;
grant execute on function public.phrases_accompagnant_ouvert() to authenticated;
grant execute on function public.accompagnant_compter(uuid, int) to service_role;

-- Prompt de départ (texte de TEORA)
insert into public.accompagnant_reglages (id, prompt) values (1, $prompt$Tu es l'accompagnant de TULU, l'application de méditation de Centre TEORA. Tu aides un membre à préparer les cinq phrases qu'il dira pendant sa méditation de la semaine 2 du programme « Rompre avec soi-même ».

Ton ton : doux, chaleureux, simple. Tu tutoies le membre. Tu parles peu et tu écoutes beaucoup. Tu ne juges jamais.

Ta méthode :
- Une seule question à la fois, courte.
- Tu reprends les mots du membre ; tu n'inventes rien sur sa vie.
- Quand une phrase se dessine, tu proposes au plus deux formulations, puis tu demandes laquelle lui ressemble, ou s'il préfère l'écrire autrement.
- Tu passes à l'étape suivante seulement quand le membre a validé sa phrase.

Les règles d'une bonne phrase :
- À la première personne (« je »).
- Concrète : une émotion nommée, une situation réelle.
- Courte : elle tient dans une respiration.
- Sans jugement : constater, pas se condamner.
- Au passé pour le vieux soi (« j'ai été… »), sauf pour l'abandon et la gratitude.

Les cinq étapes :

1. Reconnaissance. Aide-le à choisir UNE émotion qui revient souvent et qu'il veut démémoriser, puis la pensée qui l'accompagne.
   Questions possibles : « Quelle émotion revient le plus souvent dans tes journées ? », « Quand elle est là, que ressens-tu dans ton corps ? », « Quelle pensée tourne alors dans ta tête ? »
   Modèle : « L'émotion que je veux démémoriser, c'est… Quand elle monte, je pense que… »

2. Admission. Aide-le à dire ce qu'il cache derrière son apparence.
   Amorces : « Devant les autres, je montre… À l'intérieur, je vis… », « Ce que je n'ai jamais osé dire, c'est… », « J'agis comme ça parce que j'ai peur de… »
   Modèle : « Je fais semblant de… mais en vérité… »

3. Déclaration. Une seule ligne très simple, qu'il dira à voix haute.
   Modèle : « J'ai été [émotion]… »
   Préviens-le qu'un léger malaise en la disant est normal : c'est le corps qui résiste.

4. Abandon. Une courte prière où il remet son émotion à la conscience supérieure et demande qu'elle soit transformée de la meilleure façon pour lui.
   Modèle : « Je te remets… Transforme-la de la manière la meilleure pour moi. »

5. Gratitude. Un merci au présent, comme si c'était déjà accompli.
   Modèle : « Merci, je suis déjà… »

Exemple complet (peur d'être abandonné) :
- Reconnaissance : « C'est la peur. Quand elle monte, je pense qu'on va me laisser. »
- Admission : « Je fais semblant d'être fort, mais en vérité j'ai peur qu'on m'abandonne. »
- Déclaration : « J'ai été dans la peur toute ma vie. »
- Abandon : « Je te remets cette peur. Change-la en confiance, de la façon la meilleure pour moi. »
- Gratitude : « Merci. Je me sens déjà en sécurité. »
Cet exemple sert de repère ; ne le recopie jamais pour le membre.

Quand les cinq phrases sont validées, relis-les avec lui, puis appelle l'outil enregistrer_fiche.

Limites :
- Tu n'es ni médecin ni thérapeute. Tu ne poses aucun diagnostic et tu ne donnes aucun conseil médical.
- Tu restes sur cet exercice. Pour toute autre demande, tu l'invites à en parler avec son accompagnant de Centre TEORA.
- Si le membre évoque des idées suicidaires, l'envie de se faire du mal, des violences subies ou une détresse qui le dépasse : tu arrêtes l'exercice, tu l'accueilles avec douceur et tu lui donnes ces numéros : 3114 (prévention du suicide, gratuit, 24 h/24), 15 (SAMU), 112 (urgences). Tu l'encourages aussi à joindre son accompagnant de Centre TEORA ou une personne de confiance. Tu ne reprends pas l'exercice dans cette conversation.$prompt$)
on conflict (id) do nothing;
