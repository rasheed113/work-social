-- Trash, restore and permanent removal for Contractor Team Payment Distribution.
-- All mutations are restricted to the authenticated team leader.

create or replace function public.get_contractor_team_payment_distribution_trash(p_team_id bigint)
returns table(id uuid,entry_kind text,worker_profile_id uuid,worker_name text,amount numeric(24,4),occurred_at timestamptz,note text,deleted_at timestamptz)
language sql security definer stable set search_path=''
as $$
select r.id,'company_received'::text,null::uuid,null::text,r.amount,r.received_at,r.note,r.deleted_at
  from public.contractor_team_company_receipts r
  join public.contractor_teams t on t.id=r.team_id
 where r.team_id=p_team_id and r.deleted_at is not null and t.leader_profile_id=(select auth.uid())
union all
select d.id,'worker_payment'::text,d.worker_profile_id,coalesce(pr.display_name,pr.username,'Worker'),d.amount,d.paid_at,d.note,d.deleted_at
  from public.contractor_team_payment_distributions d
  join public.contractor_teams t on t.id=d.team_id
  join public.worker_profiles wp on wp.id=d.worker_profile_id
  left join public.profiles pr on pr.id=wp.profile_id
 where d.team_id=p_team_id and d.deleted_at is not null and t.leader_profile_id=(select auth.uid())
union all
select p.id,'legacy_worker_payment'::text,p.worker_profile_id,coalesce(pr.display_name,pr.username,'Worker'),p.amount,p.paid_at,p.note,p.deleted_at
  from public.contractor_team_worker_payments p
  join public.contractor_teams t on t.id=p.team_id
  join public.worker_profiles wp on wp.id=p.worker_profile_id
  left join public.profiles pr on pr.id=wp.profile_id
 where p.team_id=p_team_id and p.deleted_at is not null and t.leader_profile_id=(select auth.uid())
order by deleted_at desc,id desc;
$$;
revoke all on function public.get_contractor_team_payment_distribution_trash(bigint) from public,anon;
grant execute on function public.get_contractor_team_payment_distribution_trash(bigint) to authenticated;

create or replace function public.restore_contractor_team_payment_distribution_trash(p_team_id bigint,p_entry_id uuid,p_entry_kind text)
returns void language plpgsql security definer set search_path=''
as $$
declare v_payable_id uuid;
begin
 if not exists(select 1 from public.contractor_teams t where t.id=p_team_id and t.leader_profile_id=(select auth.uid())) then
  raise exception 'Team not found or access denied';
 end if;
 if p_entry_kind='company_received' then
  update public.contractor_team_company_receipts set deleted_at=null where id=p_entry_id and team_id=p_team_id and deleted_at is not null;
 elsif p_entry_kind='worker_payment' then
  update public.contractor_team_payment_distributions set deleted_at=null where id=p_entry_id and team_id=p_team_id and deleted_at is not null;
 elsif p_entry_kind='legacy_worker_payment' then
  update public.contractor_team_worker_payments set deleted_at=null where id=p_entry_id and team_id=p_team_id and deleted_at is not null returning payable_id into v_payable_id;
  if v_payable_id is not null then perform private.recalculate_contractor_team_payable(v_payable_id); end if;
 else
  raise exception 'Unsupported trash entry type';
 end if;
 if not found then raise exception 'Trash entry not found or already restored'; end if;
end;
$$;
revoke all on function public.restore_contractor_team_payment_distribution_trash(bigint,uuid,text) from public,anon;
grant execute on function public.restore_contractor_team_payment_distribution_trash(bigint,uuid,text) to authenticated;

create or replace function public.permanently_delete_contractor_team_payment_distribution_trash(p_team_id bigint,p_entry_id uuid,p_entry_kind text)
returns void language plpgsql security definer set search_path=''
as $$
declare v_payable_id uuid;
begin
 if not exists(select 1 from public.contractor_teams t where t.id=p_team_id and t.leader_profile_id=(select auth.uid())) then
  raise exception 'Team not found or access denied';
 end if;
 if p_entry_kind='company_received' then
  delete from public.contractor_team_company_receipts where id=p_entry_id and team_id=p_team_id and deleted_at is not null;
 elsif p_entry_kind='worker_payment' then
  delete from public.contractor_team_payment_distributions where id=p_entry_id and team_id=p_team_id and deleted_at is not null;
 elsif p_entry_kind='legacy_worker_payment' then
  select payable_id into v_payable_id from public.contractor_team_worker_payments
   where id=p_entry_id and team_id=p_team_id and deleted_at is not null for update;
  if v_payable_id is not null then
   update public.contractor_team_worker_payments set deleted_at=coalesce(deleted_at,now()) where id=p_entry_id;
   delete from public.contractor_team_worker_payments where id=p_entry_id and team_id=p_team_id and deleted_at is not null;
   perform private.recalculate_contractor_team_payable(v_payable_id);
  end if;
 else
  raise exception 'Unsupported trash entry type';
 end if;
 if not found then raise exception 'Trash entry not found or access denied'; end if;
end;
$$;
revoke all on function public.permanently_delete_contractor_team_payment_distribution_trash(bigint,uuid,text) from public,anon;
grant execute on function public.permanently_delete_contractor_team_payment_distribution_trash(bigint,uuid,text) to authenticated;

notify pgrst, 'reload schema';
