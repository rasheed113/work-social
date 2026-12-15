-- Bulk soft-trash for the authenticated worker's own Personal Work entries.
-- Uses the same ACTIVE -> TRASHED lifecycle as individual deletion; never hard-deletes.
create or replace function public.trash_all_worker_work_entries()
returns integer
language sql
security definer
set search_path = ''
as $$
  with owned_worker as (
    select wp.id from public.worker_profiles wp where wp.profile_id = (select auth.uid())
  ), moved as (
    update public.work_entries e
       set lifecycle_state = 'trashed', updated_at = now()
     where e.lifecycle_state = 'active' and e.work_context = 'my_work'
       and e.worker_profile_id in (select id from owned_worker)
    returning e.id
  ) select count(*)::integer from moved;
$$;
revoke all on function public.trash_all_worker_work_entries() from public, anon;
grant execute on function public.trash_all_worker_work_entries() to authenticated;
