-- Finance follow-up: outstanding due is calculated against the payable cohort,
-- while period cash activity remains grouped by the actual payment date.
create or replace function public.get_contractor_team_finance_summary(
  p_team_number bigint,p_start timestamptz,p_end timestamptz
)
returns table(payable numeric(24,4),paid numeric(24,4),advance_paid numeric(24,4),total_paid numeric(24,4),due numeric(24,4),paid_percent numeric(8,2))
language sql security definer stable set search_path=''
as $$
with scope as (
  select t.id team_id from public.contractor_teams t
  where t.team_number=p_team_number and t.leader_profile_id=(select auth.uid()) limit 1
), cohort as (
  select py.id,py.payable_amount from public.contractor_team_worker_payables py
  join scope s on s.team_id=py.team_id
  where py.created_at>=p_start and py.created_at<p_end
), p as (
  select coalesce(sum(payable_amount),0)::numeric(24,4) payable from cohort
), settled as (
  select coalesce(sum(pm.payable_applied_amount),0)::numeric(24,4) applied
  from public.contractor_team_worker_payments pm join cohort c on c.id=pm.payable_id
  where pm.deleted_at is null
), activity as (
  select coalesce(sum(pm.amount),0)::numeric(24,4) total_paid,
         coalesce(sum(pm.advance_amount),0)::numeric(24,4) advance_paid
  from public.contractor_team_worker_payments pm join scope s on s.team_id=pm.team_id
  where pm.paid_at>=p_start and pm.paid_at<p_end and pm.deleted_at is null
)
select p.payable,activity.total_paid,activity.advance_paid,activity.total_paid,
       greatest(p.payable-settled.applied,0)::numeric(24,4),
       case when p.payable=0 then 0::numeric else round((least(settled.applied,p.payable)/p.payable)*100,2) end
from p,settled,activity;
$$;

create or replace function public.get_contractor_team_finance_workers(
  p_team_number bigint,p_start timestamptz,p_end timestamptz
)
returns table(worker_profile_id uuid,work_id uuid,display_name text,username text,avatar_url text,payable numeric(24,4),paid numeric(24,4),advance_paid numeric(24,4),total_paid numeric(24,4),due numeric(24,4),paid_percent numeric(8,2))
language sql security definer stable set search_path=''
as $$
select wp.id,wp.work_id,pr.display_name,pr.username,pr.avatar_url,
  coalesce((select sum(py.payable_amount) from public.contractor_team_worker_payables py where py.team_id=t.id and py.worker_profile_id=wp.id and py.created_at>=p_start and py.created_at<p_end),0)::numeric(24,4),
  coalesce((select sum(pm.amount) from public.contractor_team_worker_payments pm where pm.team_id=t.id and pm.worker_profile_id=wp.id and pm.paid_at>=p_start and pm.paid_at<p_end and pm.deleted_at is null),0)::numeric(24,4),
  coalesce((select sum(pm.advance_amount) from public.contractor_team_worker_payments pm where pm.team_id=t.id and pm.worker_profile_id=wp.id and pm.paid_at>=p_start and pm.paid_at<p_end and pm.deleted_at is null),0)::numeric(24,4),
  coalesce((select sum(pm.amount) from public.contractor_team_worker_payments pm where pm.team_id=t.id and pm.worker_profile_id=wp.id and pm.paid_at>=p_start and pm.paid_at<p_end and pm.deleted_at is null),0)::numeric(24,4),
  greatest(
    coalesce((select sum(py.payable_amount) from public.contractor_team_worker_payables py where py.team_id=t.id and py.worker_profile_id=wp.id and py.created_at>=p_start and py.created_at<p_end),0)
    -coalesce((select sum(pm.payable_applied_amount) from public.contractor_team_worker_payments pm join public.contractor_team_worker_payables py on py.id=pm.payable_id where py.team_id=t.id and py.worker_profile_id=wp.id and py.created_at>=p_start and py.created_at<p_end and pm.deleted_at is null),0),0
  )::numeric(24,4),
  case when coalesce((select sum(py.payable_amount) from public.contractor_team_worker_payables py where py.team_id=t.id and py.worker_profile_id=wp.id and py.created_at>=p_start and py.created_at<p_end),0)=0 then 0::numeric
  else round(least(
    coalesce((select sum(pm.payable_applied_amount) from public.contractor_team_worker_payments pm join public.contractor_team_worker_payables py on py.id=pm.payable_id where py.team_id=t.id and py.worker_profile_id=wp.id and py.created_at>=p_start and py.created_at<p_end and pm.deleted_at is null),0),
    coalesce((select sum(py.payable_amount) from public.contractor_team_worker_payables py where py.team_id=t.id and py.worker_profile_id=wp.id and py.created_at>=p_start and py.created_at<p_end),0)
  )/nullif(coalesce((select sum(py.payable_amount) from public.contractor_team_worker_payables py where py.team_id=t.id and py.worker_profile_id=wp.id and py.created_at>=p_start and py.created_at<p_end),0),0)*100,2) end
from public.contractor_team_members m
join public.contractor_teams t on t.id=m.team_id and t.team_number=p_team_number and t.leader_profile_id=(select auth.uid())
join public.worker_profiles wp on wp.profile_id=m.profile_id
left join public.profiles pr on pr.id=wp.profile_id
group by wp.id,wp.work_id,pr.display_name,pr.username,pr.avatar_url,m.joined_at,t.id
order by coalesce(pr.display_name,pr.username,''),m.joined_at;
$$;

create or replace function public.get_contractor_team_worker_finance(
  p_team_number bigint,p_worker_profile_id uuid,p_start timestamptz,p_end timestamptz
)
returns table(payable numeric(24,4),paid numeric(24,4),advance_paid numeric(24,4),total_paid numeric(24,4),due numeric(24,4),paid_percent numeric(8,2))
language sql security definer stable set search_path=''
as $$
with scope as (
  select t.id team_id from public.contractor_teams t
  where t.team_number=p_team_number and t.leader_profile_id=(select auth.uid()) limit 1
), cohort as (
  select py.id,py.payable_amount from public.contractor_team_worker_payables py
  join scope s on s.team_id=py.team_id
  where py.worker_profile_id=p_worker_profile_id and py.created_at>=p_start and py.created_at<p_end
), p as (select coalesce(sum(payable_amount),0)::numeric(24,4) payable from cohort),
settled as (select coalesce(sum(pm.payable_applied_amount),0)::numeric(24,4) applied from public.contractor_team_worker_payments pm join cohort c on c.id=pm.payable_id where pm.deleted_at is null),
activity as (select coalesce(sum(pm.amount),0)::numeric(24,4) total_paid,coalesce(sum(pm.advance_amount),0)::numeric(24,4) advance_paid from public.contractor_team_worker_payments pm join scope s on s.team_id=pm.team_id where pm.worker_profile_id=p_worker_profile_id and pm.paid_at>=p_start and pm.paid_at<p_end and pm.deleted_at is null)
select p.payable,activity.total_paid,activity.advance_paid,activity.total_paid,greatest(p.payable-settled.applied,0)::numeric(24,4),
case when p.payable=0 then 0::numeric else round(least(settled.applied,p.payable)/p.payable*100,2) end
from p,settled,activity;
$$;

-- Keep selected-team wrappers on the same corrected ledger implementation.
create or replace function public.get_contractor_team_finance_summary_by_team_id(p_team_id bigint,p_start timestamptz,p_end timestamptz)
returns table(payable numeric(24,4),paid numeric(24,4),advance_paid numeric(24,4),total_paid numeric(24,4),due numeric(24,4),paid_percent numeric(8,2))
language sql security definer stable set search_path=''
as $$ select x.payable,x.paid,x.advance_paid,x.total_paid,x.due,x.paid_percent from public.get_contractor_team_finance_context(p_team_id) c cross join lateral public.get_contractor_team_finance_summary(c.team_number,p_start,p_end) x; $$;

create or replace function public.get_contractor_team_finance_workers_by_team_id(p_team_id bigint,p_start timestamptz,p_end timestamptz)
returns table(worker_profile_id uuid,work_id uuid,display_name text,username text,avatar_url text,payable numeric(24,4),paid numeric(24,4),advance_paid numeric(24,4),total_paid numeric(24,4),due numeric(24,4),paid_percent numeric(8,2))
language sql security definer stable set search_path=''
as $$ select x.worker_profile_id,x.work_id,x.display_name,x.username,x.avatar_url,x.payable,x.paid,x.advance_paid,x.total_paid,x.due,x.paid_percent from public.get_contractor_team_finance_context(p_team_id) c cross join lateral public.get_contractor_team_finance_workers(c.team_number,p_start,p_end) x; $$;

create or replace function public.get_contractor_team_worker_finance_by_team_id(p_team_id bigint,p_worker_profile_id uuid,p_start timestamptz,p_end timestamptz)
returns table(payable numeric(24,4),paid numeric(24,4),advance_paid numeric(24,4),total_paid numeric(24,4),due numeric(24,4),paid_percent numeric(8,2))
language sql security definer stable set search_path=''
as $$ select x.payable,x.paid,x.advance_paid,x.total_paid,x.due,x.paid_percent from public.get_contractor_team_finance_context(p_team_id) c cross join lateral public.get_contractor_team_worker_finance(c.team_number,p_worker_profile_id,p_start,p_end) x; $$;

revoke all on function public.get_contractor_team_finance_summary(bigint,timestamptz,timestamptz) from public,anon;
grant execute on function public.get_contractor_team_finance_summary(bigint,timestamptz,timestamptz) to authenticated;
revoke all on function public.get_contractor_team_finance_workers(bigint,timestamptz,timestamptz) from public,anon;
grant execute on function public.get_contractor_team_finance_workers(bigint,timestamptz,timestamptz) to authenticated;
revoke all on function public.get_contractor_team_worker_finance(bigint,uuid,timestamptz,timestamptz) from public,anon;
grant execute on function public.get_contractor_team_worker_finance(bigint,uuid,timestamptz,timestamptz) to authenticated;

-- Salary policy changes become effective-dated revisions instead of overwriting history.
create or replace function public.revise_salary_policy(p_policy_id uuid,p_input jsonb)
returns setof public.salary_policies
language plpgsql security definer set search_path=''
as $$
declare
  v_worker_id uuid := public.current_worker_profile_id();
  v_old public.salary_policies;
  v_new public.salary_policies;
  v_start date;
begin
  if v_worker_id is null then raise exception 'Worker Identity is unavailable'; end if;
  select * into v_old from public.salary_policies where id=p_policy_id and worker_profile_id=v_worker_id for update;
  if not found then raise exception 'Salary policy not found or access denied'; end if;
  if v_old.effective_to is not null then raise exception 'A historical salary policy cannot be edited; create a new effective policy instead'; end if;
  v_new := jsonb_populate_record(null::public.salary_policies,p_input);
  v_start := v_new.salary_start_date;
  if v_start is null or v_start <= v_old.salary_start_date then
    raise exception 'A revised salary policy must start after the existing policy start date to preserve historical calculations';
  end if;
  update public.salary_policies set effective_to=v_start-1,updated_at=now() where id=v_old.id;
  insert into public.salary_policies(
    worker_profile_id,salary_amount,currency,salary_type,working_hours,overtime_multiplier,sunday_paid,holidays_paid,
    attendance_notification_time,pay_date,salary_start_date,total_salary,basic_salary,attendance_allowance,other_allowance,
    absent_rule,salary_deduction_per_absent_day,allowance_loss_rule,allowance_loss_after_absences,leave_treatment,custom_rule_note
  ) values (
    v_worker_id,v_new.salary_amount,v_new.currency,v_new.salary_type,v_new.working_hours,coalesce(v_new.overtime_multiplier,1),
    coalesce(v_new.sunday_paid,false),coalesce(v_new.holidays_paid,false),v_new.attendance_notification_time,v_new.pay_date,
    v_new.salary_start_date,v_new.total_salary,v_new.basic_salary,v_new.attendance_allowance,v_new.other_allowance,
    v_new.absent_rule,v_new.salary_deduction_per_absent_day,v_new.allowance_loss_rule,v_new.allowance_loss_after_absences,
    v_new.leave_treatment,v_new.custom_rule_note
  ) returning * into v_new;
  return next v_new;
end;
$$;
revoke all on function public.revise_salary_policy(uuid,jsonb) from public,anon;
grant execute on function public.revise_salary_policy(uuid,jsonb) to authenticated;

-- Computable recurring allowances are included in the current Salary Person month.
create or replace function public.get_salary_person_month_allowance_total(p_month date)
returns numeric(24,4)
language plpgsql security invoker stable set search_path=''
as $$
declare
  v_worker_id uuid := public.current_worker_profile_id();
  v_start date := date_trunc('month',p_month)::date;
  v_end date := (date_trunc('month',p_month)+interval '1 month - 1 day')::date;
  v_present integer := 0;
  v_absent integer := 0;
  v_leave integer := 0;
  v_leave_treatment text;
  v_total numeric(24,4);
begin
  if v_worker_id is null then raise exception 'Worker Identity is unavailable'; end if;
  select sp.leave_treatment into v_leave_treatment
  from public.salary_policies sp
  where sp.worker_profile_id=v_worker_id and sp.salary_start_date<=v_end
    and (sp.effective_to is null or sp.effective_to>=v_start)
  order by sp.salary_start_date desc,sp.created_at desc limit 1;
  select count(*) filter(where status='present')::integer,
         count(*) filter(where status='absent')::integer,
         count(*) filter(where status='leave')::integer
    into v_present,v_absent,v_leave
  from public.salary_attendance_records
  where worker_profile_id=v_worker_id and attendance_date between v_start and v_end;
  select coalesce(sum(a.amount),0)::numeric(24,4) into v_total
  from public.salary_allowances a
  where a.worker_profile_id=v_worker_id
    and a.effective_from<=v_end and (a.effective_to is null or a.effective_to>=v_start)
    and (
      (a.frequency='monthly')
      or (a.frequency='other' and date_trunc('month',a.effective_from)::date=v_start)
    )
    and case a.eligibility_rule
      when 'always' then true
      when 'present_only' then v_present>0
      when 'after_absences' then v_absent<coalesce(a.loss_after_count,1)
      when 'after_unpaid_leaves' then v_leave_treatment='unpaid' and v_leave<coalesce(a.loss_after_count,1)
      when 'custom' then false
      else false
    end;
  return coalesce(v_total,0);
end;
$$;
revoke all on function public.get_salary_person_month_allowance_total(date) from public,anon;
grant execute on function public.get_salary_person_month_allowance_total(date) to authenticated;
