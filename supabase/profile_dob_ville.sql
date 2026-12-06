-- Carte d'étudiant : date de naissance (profiles.dob) et ville / Fonenana (profiles.ville).
-- Idempotent : ne supprime rien. À exécuter dans Supabase > SQL Editor.

-- 1) S'assure que les colonnes existent (sans toucher à leur type si elles existent déjà)
alter table public.profiles add column if not exists dob text not null default '';
alter table public.profiles add column if not exists ville text not null default '';

-- 2) Récupère, pour les comptes déjà créés, les valeurs saisies à l'inscription (métadonnées auth)
--    sans écraser ce qui est déjà renseigné.
do $$
declare t text;
begin
  update public.profiles p
     set ville = u.raw_user_meta_data->>'ville'
    from auth.users u
   where u.id = p.id and coalesce(p.ville, '') = '' and coalesce(u.raw_user_meta_data->>'ville', '') <> '';

  select data_type into t from information_schema.columns
   where table_schema = 'public' and table_name = 'profiles' and column_name = 'dob';
  if t = 'text' or t = 'character varying' then
    update public.profiles p
       set dob = u.raw_user_meta_data->>'dob'
      from auth.users u
     where u.id = p.id and coalesce(p.dob, '') = '' and coalesce(u.raw_user_meta_data->>'dob', '') <> '';
  elsif t = 'date' then
    update public.profiles p
       set dob = (u.raw_user_meta_data->>'dob')::date
      from auth.users u
     where u.id = p.id and p.dob is null and (u.raw_user_meta_data->>'dob') ~ '^\d{4}-\d{2}-\d{2}$';
  end if;
end $$;

-- 3) Droit de mise à jour : l'élève modifie sa propre ligne (déjà nécessaire pour la photo et la progression).
--    Si la mise à jour de dob/ville est refusée dans l'app, vérifiez la policy UPDATE de public.profiles
--    (using / with check : id = auth.uid()).
