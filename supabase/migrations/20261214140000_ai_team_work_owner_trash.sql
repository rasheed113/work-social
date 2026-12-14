-- Owner-scoped soft trash for contractor Team Work.
-- Reuses the existing lifecycle_state and existing Team Work Trash/restore UI.
create or replace function public.trash_contractor_team_work_entry(p_entry_id uuid)
returns uuid
language sql
security definer
set search_path = ''
as $$
  update public.worker_team_work_entries e
     set lifecycle_state = 'trashed',
         updated_at = now()
   where e.id = p_entry_id
     and e.lifecycle_state = 'active'
     and exists (
       select 1
         from public.contractor_teams t
        where t.id = e.team_id
          and t.leader_profile_id = (select auth.uid())
     )
  returning e.id;
$$;

revoke all on function public.trash_contractor_team_work_entry(uuid) from public, anon;
grant execute on function public.trash_contractor_team_work_entry(uuid) to authenticated;
