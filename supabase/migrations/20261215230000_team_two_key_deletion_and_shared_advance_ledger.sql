-- Two-key Team Work deletion and shared Worker/Contractor advance reconciliation.
-- Keep canonical rows for foreign-key/payment audit integrity; hide only after both deletion keys are set.
alter table public.worker_team_work_entries
  add column if not exists worker_permanently_deleted_at timestamptz;

create or replace function public.permanently_remove_contractor_team_work_entry(p_entry_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  update public.worker_team_work_entries e
     set contractor_deleted_at=coalesce(e.contractor_deleted_at,now()),
         contractor_deleted_by=coalesce(e.contractor_deleted_by,(select auth.uid())),
         contractor_permanently_deleted_at=now(),
         worker_permanently_deleted_at=case
           when e.lifecycle_state='trashed' then coalesce(e.worker_permanently_deleted_at,now())
           else e.worker_permanently_deleted_at
         end,
         updated_at=now()
   where e.id=p_entry_id
     and (e.contractor_deleted_at is not null or e.lifecycle_state='trashed')
     and e.contractor_permanently_deleted_at is null
     and exists(select 1 from public.contractor_teams t where t.id=e.team_id and t.leader_profile_id=(select auth.uid()));
  if not found then return false; end if;
  update public.contractor_team_worker_payables
     set contractor_deleted_at=now(),payable_amount=0
   where work_entry_id=p_entry_id;
  return true;
end;
$$;
revoke all on function public.permanently_remove_contractor_team_work_entry(uuid) from public,anon;
grant execute on function public.permanently_remove_contractor_team_work_entry(uuid) to authenticated;

create or replace function public.get_worker_team_work_trash(p_team_number bigint)
returns table(id uuid,item_name text,size text[],quantity numeric,rate numeric,total numeric,special_note text,occurred_at timestamptz,updated_at timestamptz,worker_profile_id uuid,worker_display_name text,worker_username text,worker_avatar_url text)
language sql security definer stable set search_path='' as $$
  select e.id,e.item_name,e.size,e.quantity,e.rate,e.total,e.special_note,e.occurred_at,e.updated_at,
         e.worker_profile_id,p.display_name,p.username,p.avatar_url
  from public.worker_team_work_entries e
  join public.contractor_teams t on t.id=e.team_id
  join public.worker_profiles wp on wp.id=e.worker_profile_id
  left join public.profiles p on p.id=wp.profile_id
  where t.team_number=p_team_number
    and (
      (t.leader_profile_id=(select auth.uid())
       and (e.contractor_deleted_at is not null or e.lifecycle_state='trashed')
       and e.contractor_permanently_deleted_at is null)
      or
      (wp.profile_id=(select auth.uid())
       and exists(select 1 from public.contractor_team_members m where m.team_id=e.team_id and m.profile_id=(select auth.uid()))
       and e.lifecycle_state='trashed'
       and e.worker_permanently_deleted_at is null)
    )
  order by e.updated_at desc,e.id desc;
$$;
revoke all on function public.get_worker_team_work_trash(bigint) from public,anon;
grant execute on function public.get_worker_team_work_trash(bigint) to authenticated;

-- Worker Team Finance counts both manually recorded receipts and Contractor payments.
create or replace function public.get_worker_team_finance_summary(p_team_number bigint)
returns table(daily_earnings numeric,weekly_earnings numeric,monthly_earnings numeric,total_earnings numeric,received_amount numeric,current_balance numeric,advance_amount numeric)
language sql stable security definer set search_path='' as $$
with ctx as (
  select c.team_id,c.worker_profile_id from public.get_worker_team_work_context(p_team_number) c limit 1
), work as (
  select
    coalesce(sum(case when e.occurred_at >= (date_trunc('day',now() at time zone 'Asia/Karachi') at time zone 'Asia/Karachi')
      and e.occurred_at < ((date_trunc('day',now() at time zone 'Asia/Karachi')+interval '1 day') at time zone 'Asia/Karachi') then e.total else 0 end),0)::numeric(24,4) daily,
    coalesce(sum(case when e.occurred_at >= (date_trunc('week',now() at time zone 'Asia/Karachi') at time zone 'Asia/Karachi')
      and e.occurred_at < ((date_trunc('week',now() at time zone 'Asia/Karachi')+interval '7 days') at time zone 'Asia/Karachi') then e.total else 0 end),0)::numeric(24,4) weekly,
    coalesce(sum(case when e.occurred_at >= (date_trunc('month',now() at time zone 'Asia/Karachi') at time zone 'Asia/Karachi')
      and e.occurred_at < ((date_trunc('month',now() at time zone 'Asia/Karachi')+interval '1 month') at time zone 'Asia/Karachi') then e.total else 0 end),0)::numeric(24,4) monthly,
    coalesce(sum(e.total),0)::numeric(24,4) lifetime
  from public.worker_team_work_entries e join ctx c on c.team_id=e.team_id and c.worker_profile_id=e.worker_profile_id
  where e.lifecycle_state='active' and e.worker_permanently_deleted_at is null
), received as (
  select coalesce(sum(x.amount),0)::numeric(24,4) total from (
    select r.amount from public.worker_team_finance_received r join ctx c on c.team_id=r.team_id and c.worker_profile_id=r.worker_profile_id
    union all
    select pm.amount from public.contractor_team_worker_payments pm join ctx c on c.team_id=pm.team_id and c.worker_profile_id=pm.worker_profile_id
    where pm.deleted_at is null
  ) x
)
select w.daily,w.weekly,w.monthly,w.lifetime,r.total,
       greatest(w.lifetime-r.total,0)::numeric(24,4),
       greatest(r.total-w.lifetime,0)::numeric(24,4)
from work w cross join received r;
$$;
revoke all on function public.get_worker_team_finance_summary(bigint) from public,anon;
grant execute on function public.get_worker_team_finance_summary(bigint) to authenticated;

create or replace function public.get_worker_team_finance_received_history(p_team_number bigint)
returns table(id uuid,amount numeric,received_at timestamptz,note text)
language sql stable security definer set search_path='' as $$
  select r.id,r.amount,r.received_at,r.note
  from public.worker_team_finance_received r
  join public.get_worker_team_work_context(p_team_number) c on c.team_id=r.team_id and c.worker_profile_id=r.worker_profile_id
  union all
  select pm.id,pm.amount,pm.paid_at,coalesce(pm.note,'Contractor payment')
  from public.contractor_team_worker_payments pm
  join public.get_worker_team_work_context(p_team_number) c on c.team_id=pm.team_id and c.worker_profile_id=pm.worker_profile_id
  where pm.deleted_at is null
  order by 3 desc,1 desc;
$$;
revoke all on function public.get_worker_team_finance_received_history(bigint) from public,anon;
grant execute on function public.get_worker_team_finance_received_history(bigint) to authenticated;

-- Current advance balance is calculated per worker across all time, so one worker's advance
-- can never be offset by another worker's earnings. Period filters still apply to paid/payable/due.
create or replace function public.get_contractor_team_finance_summary(p_team_number bigint,p_start timestamptz,p_end timestamptz)
returns table(payable numeric,paid numeric,advance_paid numeric,total_paid numeric,due numeric,paid_percent numeric)
language sql stable security definer set search_path='' as $$
with scope as (
  select t.id team_id from public.contractor_teams t
  where t.team_number=p_team_number and t.leader_profile_id=(select auth.uid()) limit 1
), cohort as (
  select py.id,py.payable_amount from public.contractor_team_worker_payables py join scope s on s.team_id=py.team_id
  where py.created_at>=p_start and py.created_at<p_end
), p as (
  select coalesce(sum(payable_amount),0)::numeric(24,4) payable from cohort
), settled as (
  select coalesce(sum(pm.payable_applied_amount),0)::numeric(24,4) applied
  from public.contractor_team_worker_payments pm join cohort c on c.id=pm.payable_id where pm.deleted_at is null
), activity as (
  select coalesce(sum(pm.amount),0)::numeric(24,4) total_paid
  from public.contractor_team_worker_payments pm join scope s on s.team_id=pm.team_id
  where pm.paid_at>=p_start and pm.paid_at<p_end and pm.deleted_at is null
), paid_by_worker as (
  select pm.worker_profile_id,sum(pm.amount)::numeric(24,4) paid
  from public.contractor_team_worker_payments pm join scope s on s.team_id=pm.team_id
  where pm.deleted_at is null group by pm.worker_profile_id
), hidden_earnings as (
  select e.worker_profile_id,sum(e.total)::numeric(24,4) hidden_earned
  from public.worker_team_work_entries e join scope s on s.team_id=e.team_id
  where e.lifecycle_state='active' and e.contractor_deleted_at is not null and e.worker_permanently_deleted_at is null
  group by e.worker_profile_id
), visible_payables as (
  select py.worker_profile_id,sum(py.payable_amount)::numeric(24,4) visible_payable
  from public.contractor_team_worker_payables py join scope s on s.team_id=py.team_id
  where py.contractor_deleted_at is null
  group by py.worker_profile_id
), worker_ids as (
  select worker_profile_id from paid_by_worker
  union select worker_profile_id from hidden_earnings
  union select worker_profile_id from visible_payables
), balances as (
  select
    coalesce(sum(greatest(greatest(coalesce(pb.paid,0)-coalesce(he.hidden_earned,0),0)-coalesce(vp.visible_payable,0),0)),0)::numeric(24,4) advance_balance,
    coalesce(sum(greatest(coalesce(vp.visible_payable,0)-greatest(coalesce(pb.paid,0)-coalesce(he.hidden_earned,0),0),0)),0)::numeric(24,4) due_balance
  from worker_ids ids
  left join paid_by_worker pb on pb.worker_profile_id=ids.worker_profile_id
  left join hidden_earnings he on he.worker_profile_id=ids.worker_profile_id
  left join visible_payables vp on vp.worker_profile_id=ids.worker_profile_id
)
select p.payable,activity.total_paid,balances.advance_balance,activity.total_paid,
       balances.due_balance,
       case when p.payable=0 then 0::numeric else round((least(settled.applied,p.payable)/p.payable)*100,2) end
from p,settled,activity,balances;
$$;
revoke all on function public.get_contractor_team_finance_summary(bigint,timestamptz,timestamptz) from public,anon;
grant execute on function public.get_contractor_team_finance_summary(bigint,timestamptz,timestamptz) to authenticated;revoke all on function public.get_contractor_team_finance_summary(bigint,timestamptz,timestamptz) from public,anon;
grant execute on function public.get_contractor_team_finance_summary(bigint,timestamptz,timestamptz) to authenticated;

create or replace function public.get_contractor_team_worker_finance(p_team_number bigint,p_worker_profile_id uuid,p_start timestamptz,p_end timestamptz)
returns table(payable numeric,paid numeric,advance_paid numeric,total_paid numeric,due numeric,paid_percent numeric)
language sql stable security definer set search_path='' as $$
with scope as (
  select t.id team_id from public.contractor_teams t
  where t.team_number=p_team_number and t.leader_profile_id=(select auth.uid()) limit 1
), cohort as (
  select py.id,py.payable_amount from public.contractor_team_worker_payables py join scope s on s.team_id=py.team_id
  where py.worker_profile_id=p_worker_profile_id and py.created_at>=p_start and py.created_at<p_end
), p as (
  select coalesce(sum(payable_amount),0)::numeric(24,4) payable from cohort
), settled as (
  select coalesce(sum(pm.payable_applied_amount),0)::numeric(24,4) applied
  from public.contractor_team_worker_payments pm join cohort c on c.id=pm.payable_id where pm.deleted_at is null
), activity as (
  select coalesce(sum(pm.amount),0)::numeric(24,4) total_paid
  from public.contractor_team_worker_payments pm join scope s on s.team_id=pm.team_id
  where pm.worker_profile_id=p_worker_profile_id and pm.paid_at>=p_start and pm.paid_at<p_end and pm.deleted_at is null
), hidden_earned as (
  select coalesce(sum(e.total),0)::numeric(24,4) total
  from public.worker_team_work_entries e join scope s on s.team_id=e.team_id
  where e.worker_profile_id=p_worker_profile_id and e.lifecycle_state='active'
    and e.contractor_deleted_at is not null and e.worker_permanently_deleted_at is null
), visible_payable as (
  select coalesce(sum(py.payable_amount),0)::numeric(24,4) total
  from public.contractor_team_worker_payables py join scope s on s.team_id=py.team_id
  where py.worker_profile_id=p_worker_profile_id and py.contractor_deleted_at is null
), all_paid as (
  select coalesce(sum(pm.amount),0)::numeric(24,4) total
  from public.contractor_team_worker_payments pm join scope s on s.team_id=pm.team_id
  where pm.worker_profile_id=p_worker_profile_id and pm.deleted_at is null
), balance as (
  select greatest(greatest(all_paid.total-hidden_earned.total,0)-visible_payable.total,0)::numeric(24,4) advance,
         greatest(visible_payable.total-greatest(all_paid.total-hidden_earned.total,0),0)::numeric(24,4) due
  from all_paid cross join hidden_earned cross join visible_payable
)
select p.payable,activity.total_paid,balance.advance,activity.total_paid,
       balance.due,
       case when p.payable=0 then 0::numeric else round((least(settled.applied,p.payable)/p.payable)*100,2) end
from p,settled,activity,balance;
$$;
revoke all on function public.get_contractor_team_worker_finance(bigint,uuid,timestamptz,timestamptz) from public,anon;
grant execute on function public.get_contractor_team_worker_finance(bigint,uuid,timestamptz,timestamptz) to authenticated;revoke all on function public.get_contractor_team_worker_finance(bigint,uuid,timestamptz,timestamptz) from public,anon;
grant execute on function public.get_contractor_team_worker_finance(bigint,uuid,timestamptz,timestamptz) to authenticated;
