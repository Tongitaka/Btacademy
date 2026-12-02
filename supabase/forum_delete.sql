-- BRIEVILLE TECH ACADEMY : (1) supprimer un message privé (MP) ou toute une conversation ; (2) supprimer / vider les notifications.
-- À exécuter UNE fois dans Supabase > SQL Editor, APRÈS supabase_forum.sql et forum_media.sql. Peut être relancé sans risque.

-- (1) MP : "supprimer chez moi" = la conversation disparaît seulement pour toi ; l'autre personne la garde.
alter table public.forum_dm add column if not exists del_by uuid[] not null default '{}';

-- on peut supprimer SES propres messages envoyés (disparaissent pour les deux)
drop policy if exists "fd_delete_own" on public.forum_dm;
create policy "fd_delete_own" on public.forum_dm for delete to authenticated using (from_uid = auth.uid());

create or replace function public.forum_dm_clear(peer uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.forum_dm set del_by = array_append(del_by, auth.uid())
   where ((from_uid = auth.uid() and to_uid = peer) or (to_uid = auth.uid() and from_uid = peer)) and not (auth.uid() = any(del_by));
  -- si les deux ont supprimé : effacement définitif
  delete from public.forum_dm
   where ((from_uid = auth.uid() and to_uid = peer) or (to_uid = auth.uid() and from_uid = peer))
     and from_uid = any(del_by) and to_uid = any(del_by);
  delete from public.notifs where uid = auth.uid() and kind = 'dm' and notifs.peer = forum_dm_clear.peer;
end $$;
grant execute on function public.forum_dm_clear(uuid) to authenticated;

-- (2) Notifications : chacun supprime les siennes
drop policy if exists "nf_delete" on public.notifs;
create policy "nf_delete" on public.notifs for delete to authenticated using (uid = auth.uid());
grant delete on public.notifs to authenticated;

notify pgrst, 'reload schema';
