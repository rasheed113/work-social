-- Track company-side lot completion separately from worker production and company cash receipts.
-- Historical contractor lots remain Pending until the contractor explicitly marks them complete.

alter table public.contractor_work_entries
  add column if not exists company_work_status text not null default 'pending',
  add column if not exists company_completed_at timestamptz;

do $$
begin
  alter table public.contractor_work_entries
    add constraint contractor_work_entries_company_work_status_check
    check (company_work_status in ('pending','completed'));
exception
  when duplicate_object then null;
end;
$$;

create index if not exists contractor_work_entries_team_company_status_idx
  on public.contractor_work_entries(team_id,company_work_status,occurred_at desc,id desc)
  where team_id is not null;

create or replace function public.mark_contractor_team_company_lot_completed(
  p_team_id bigint,
  p_entry_id uuid
) returns boolean
language plpgsql
security definer
set search_path=''
as $$
begin
  if not exists (
    select 1 from public.contractor_teams t
    where t.id=p_team_id and t.leader_profile_id=(select auth.uid())
  ) then
    raise exception 'Team not found or access denied';
  end if;

  update public.contractor_work_entries e
     set company_work_status='completed',
         company_completed_at=coalesce(e.company_completed_at,now())
   where e.id=p_entry_id
     and e.team_id=p_team_id
     and e.profile_id=(select auth.uid());

  if not found then
    raise exception 'Company lot not found in this team';
  end if;

  return true;
end;
$$;

revoke all on function public.mark_contractor_team_company_lot_completed(bigint,uuid) from public,anon;
grant execute on function public.mark_contractor_team_company_lot_completed(bigint,uuid) to authenticated;

create or replace function public.get_contractor_team_company_lot_finance_summary(
  p_team_id bigint
) returns table(
  total_lot_value numeric(24,4),
  pending_lot_value numeric(24,4),
  completed_lot_value numeric(24,4),
  total_lots bigint,
  pending_lots bigint,
  completed_lots bigint
)
language sql
security definer
stable
set search_path=''
as $$
  select
    coalesce(sum(e.total),0)::numeric(24,4),
    coalesce(sum(e.total) filter (where e.company_work_status='pending'),0)::numeric(24,4),
    coalesce(sum(e.total) filter (where e.company_work_status='completed'),0)::numeric(24,4),
    count(*)::bigint,
    count(*) filter (where e.company_work_status='pending')::bigint,
    count(*) filter (where e.company_work_status='completed')::bigint
  from public.contractor_work_entries e
  join public.contractor_teams t on t.id=e.team_id
  where e.team_id=p_team_id
    and e.profile_id=(select auth.uid())
    and t.leader_profile_id=(select auth.uid());
$$;

revoke all on function public.get_contractor_team_company_lot_finance_summary(bigint) from public,anon;
grant execute on function public.get_contractor_team_company_lot_finance_summary(bigint) to authenticated;

create or replace function public.get_contractor_team_company_lot_finance_history(
  p_team_id bigint,
  p_limit integer default 5,
  p_offset integer default 0
) returns table(
  id uuid,
  total numeric(24,4),
  occurred_at timestamptz,
  company_work_status text,
  company_completed_at timestamptz
)
language sql
security definer
stable
set search_path=''
as $$
  select e.id,e.total,e.occurred_at,e.company_work_status,e.company_completed_at
  from public.contractor_work_entries e
  join public.contractor_teams t on t.id=e.team_id
  where e.team_id=p_team_id
    and e.profile_id=(select auth.uid())
    and t.leader_profile_id=(select auth.uid())
  order by e.occurred_at desc,e.id desc
  limit greatest(1,least(coalesce(p_limit,5),50))
  offset greatest(coalesce(p_offset,0),0);
$$;

revoke all on function public.get_contractor_team_company_lot_finance_history(bigint,integer,integer) from public,anon;
grant execute on function public.get_contractor_team_company_lot_finance_history(bigint,integer,integer) to authenticated;
