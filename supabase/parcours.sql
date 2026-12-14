-- Etape 1 : formule choisie à l'inscription (module seul / cours complet).
-- Idempotent : ne supprime rien. À exécuter UNE fois dans Supabase > SQL Editor.
-- parcours = 'full' (tous les cours, comportement d'origine) ou 'module' ; mod_idx = numéro du module choisi (0..9).
alter table public.profiles add column if not exists parcours text not null default 'full';
alter table public.profiles add column if not exists mod_idx integer;

-- Récupère, pour d'éventuels comptes déjà créés avec ces métadonnées, la formule saisie à l'inscription.
update public.profiles p
   set parcours = 'module', mod_idx = (u.raw_user_meta_data->>'mod')::int
  from auth.users u
 where u.id = p.id and u.raw_user_meta_data->>'parcours' = 'module'
   and (u.raw_user_meta_data->>'mod') ~ '^[0-9]+$' and p.mod_idx is null;

grant select, insert, update on public.profiles to authenticated;
