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


-- Preserve company lot status through the existing team-scoped Trash lifecycle.
alter table public.contractor_work_entry_trash
  add column if not exists company_work_status text not null default 'pending',
  add column if not exists company_completed_at timestamptz;

do $$
begin
  alter table public.contractor_work_entry_trash
    add constraint contractor_work_entry_trash_company_work_status_check
    check (company_work_status in ('pending','completed'));
exception
  when duplicate_object then null;
end;
$$;

create or replace function public.move_contractor_work_entry_to_trash()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or old.profile_id is distinct from auth.uid() then
    raise exception 'not authorized';
  end if;

  insert into public.contractor_work_entry_trash (
    id, profile_id, item_name, size, pieces, rate_per_piece,
    commission_type, commission_value, commission_mode,
    commission_per_piece, actual_rate_per_piece, total,
    occurred_at, special_note, deleted_at, team_id,
    company_work_status, company_completed_at
  ) values (
    old.id, old.profile_id, old.item_name, old.size, old.pieces, old.rate_per_piece,
    old.commission_type, old.commission_value, old.commission_mode,
    old.commission_per_piece, old.actual_rate_per_piece, old.total,
    old.occurred_at, old.special_note, now(), old.team_id,
    old.company_work_status, old.company_completed_at
  )
  on conflict (id) do update set
    profile_id = excluded.profile_id,
    item_name = excluded.item_name,
    size = excluded.size,
    pieces = excluded.pieces,
    rate_per_piece = excluded.rate_per_piece,
    commission_type = excluded.commission_type,
    commission_value = excluded.commission_value,
    commission_mode = excluded.commission_mode,
    commission_per_piece = excluded.commission_per_piece,
    actual_rate_per_piece = excluded.actual_rate_per_piece,
    total = excluded.total,
    occurred_at = excluded.occurred_at,
    special_note = excluded.special_note,
    deleted_at = excluded.deleted_at,
    team_id = excluded.team_id,
    company_work_status = excluded.company_work_status,
    company_completed_at = excluded.company_completed_at;

  return old;
end;
$$;

revoke all on function public.move_contractor_work_entry_to_trash() from public,anon;
grant execute on function public.move_contractor_work_entry_to_trash() to authenticated;

create or replace function public.restore_contractor_work_entry_from_trash(p_entry_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_entry public.contractor_work_entry_trash%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select t.* into v_entry
  from public.contractor_work_entry_trash t
  where t.id=p_entry_id and t.profile_id=v_uid
  for update;

  if not found then return false; end if;

  if v_entry.team_id is not null and not exists (
    select 1 from public.contractor_teams t
    where t.id=v_entry.team_id and t.leader_profile_id=v_uid
  ) then
    raise exception 'Team not found or access denied';
  end if;

  insert into public.contractor_work_entries (
    id,profile_id,item_name,size,pieces,rate_per_piece,
    commission_type,commission_value,commission_mode,
    commission_per_piece,actual_rate_per_piece,total,
    occurred_at,special_note,team_id,
    company_work_status,company_completed_at
  ) values (
    v_entry.id,v_entry.profile_id,v_entry.item_name,v_entry.size,
    v_entry.pieces,v_entry.rate_per_piece,
    v_entry.commission_type,v_entry.commission_value,v_entry.commission_mode,
    v_entry.commission_per_piece,v_entry.actual_rate_per_piece,v_entry.total,
    v_entry.occurred_at,v_entry.special_note,v_entry.team_id,
    v_entry.company_work_status,v_entry.company_completed_at
  );

  delete from public.contractor_work_entry_trash
  where id=v_entry.id and profile_id=v_uid;

  if not found then
    raise exception 'Trash entry changed before restore completed';
  end if;

  return true;
end;
$$;

revoke all on function public.restore_contractor_work_entry_from_trash(uuid) from public,anon;
grant execute on function public.restore_contractor_work_entry_from_trash(uuid) to authenticated;
