-- L'accompagnant « Mes phrases de méditation » s'ouvre dès que l'étape 1 est terminée :
-- le membre peut préparer ses phrases avant de commencer les 7 jours de l'étape 2.
-- Il se referme quand l'étape 2 est terminée (le parcours passe à l'étape 3).
create or replace function public.phrases_accompagnant_ouvert()
returns boolean language sql stable security definer set search_path = public as $$
  select public.can_read() and (
    public.is_guide()
    or exists (select 1 from public.parcours p where p.user_id = auth.uid() and p.etape = 2)
  )
$$;
revoke all on function public.phrases_accompagnant_ouvert() from public, anon;
grant execute on function public.phrases_accompagnant_ouvert() to authenticated;
