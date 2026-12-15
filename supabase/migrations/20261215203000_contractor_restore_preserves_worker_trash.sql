-- Keep Contractor restore independent from the Worker's own Trash state.
-- A Contractor restore clears only Contractor-side deletion; it never restores the Worker's key.
create or replace function public.restore_contractor_team_work_entry(p_entry_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare
  v_total numeric(24,4);
  v_payable_id uuid;
  v_worker_lifecycle text;
begin
  update public.worker_team_work_entries e
     set contractor_deleted_at=null,
         contractor_deleted_by=null,
         contractor_permanently_deleted_at=null,
         updated_at=now()
   where e.id=p_entry_id
     and e.contractor_deleted_at is not null
     and exists(
       select 1 from public.contractor_teams t
       where t.id=e.team_id and t.leader_profile_id=(select auth.uid())
     )
  returning e.total,e.lifecycle_state into v_total,v_worker_lifecycle;

  if not found then return false; end if;

  update public.contractor_team_worker_payables
     set contractor_deleted_at=null,
         payable_amount=case when v_worker_lifecycle='active' then v_total else 0 end
   where work_entry_id=p_entry_id
  returning id into v_payable_id;

  if v_payable_id is not null and v_worker_lifecycle='active' then
    perform private.recalculate_contractor_team_payable(v_payable_id);
  end if;

  update public.contractor_team_work_entry_disputes
     set status='resolved',resolved_at=now(),resolved_by=(select auth.uid())
   where work_entry_id=p_entry_id and status='pending';

  return true;
end;
$$;
revoke all on function public.restore_contractor_team_work_entry(uuid) from public,anon;
grant execute on function public.restore_contractor_team_work_entry(uuid) to authenticated;
