-- Contractor-side Team Work deletion is independent from the worker's original record.
-- The canonical entry and its revision snapshots remain available to the worker.
-- Contractor deletion only hides the entry from Contractor work/finance; restore reactivates it.
alter table public.worker_team_work_entries
  add column if not exists contractor_deleted_at timestamptz,
  add column if not exists contractor_deleted_by uuid references public.profiles(id) on delete set null,
  add column if not exists contractor_permanently_deleted_at timestamptz;

alter table public.contractor_team_worker_payables
  add column if not exists contractor_deleted_at timestamptz;

-- Existing entries already in either side's Trash must not keep contributing an active payable.
update public.contractor_team_worker_payables py
   set payable_amount=0
 where exists (
   select 1 from public.worker_team_work_entries e
   where e.id=py.work_entry_id
     and (e.lifecycle_state='trashed' or e.contractor_deleted_at is not null or e.contractor_permanently_deleted_at is not null)
 );

create index if not exists worker_team_work_entries_contractor_trash_idx
  on public.worker_team_work_entries(team_id, contractor_deleted_at desc, occurred_at desc)
  where contractor_deleted_at is not null;

create table if not exists public.contractor_team_work_entry_disputes (
  id uuid primary key default gen_random_uuid(),
  team_id bigint not null references public.contractor_teams(id) on delete cascade,
  work_entry_id uuid not null references public.worker_team_work_entries(id) on delete cascade,
  worker_profile_id uuid not null references public.profiles(id) on delete cascade,
  note text not null check (char_length(btrim(note)) between 1 and 2000),
  status text not null default 'pending' check (status in ('pending','resolved')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles(id) on delete set null
);
create unique index if not exists contractor_team_work_entry_disputes_pending_idx
  on public.contractor_team_work_entry_disputes(work_entry_id) where status='pending';
create index if not exists contractor_team_work_entry_disputes_team_idx
  on public.contractor_team_work_entry_disputes(team_id,status,created_at desc);
alter table public.contractor_team_work_entry_disputes enable row level security;
revoke all on public.contractor_team_work_entry_disputes from anon,authenticated;
grant select on public.contractor_team_work_entry_disputes to authenticated;
create policy contractor_team_work_entry_disputes_worker_select
  on public.contractor_team_work_entry_disputes for select to authenticated
  using (worker_profile_id=(select auth.uid()));
create policy contractor_team_work_entry_disputes_owner_select
  on public.contractor_team_work_entry_disputes for select to authenticated
  using (exists(select 1 from public.contractor_teams t where t.id=team_id and t.leader_profile_id=(select auth.uid())));

-- Contractor's first key: hide the entry from Contractor work and remove its payable amount.
-- Do not change lifecycle_state: the Worker still owns and sees their original entry.
create or replace function public.trash_contractor_team_work_entry(p_entry_id uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_team_id bigint; v_payable_id uuid;
begin
  update public.worker_team_work_entries e
     set contractor_deleted_at=now(), contractor_deleted_by=(select auth.uid()), updated_at=now()
   where e.id=p_entry_id
     and e.contractor_deleted_at is null
     and e.contractor_permanently_deleted_at is null
     and exists(select 1 from public.contractor_teams t where t.id=e.team_id and t.leader_profile_id=(select auth.uid()))
  returning e.team_id into v_team_id;
  if v_team_id is null then return null; end if;

  update public.contractor_team_worker_payables
     set contractor_deleted_at=now(), payable_amount=0
   where work_entry_id=p_entry_id
  returning id into v_payable_id;

  return p_entry_id;
end;
$$;
revoke all on function public.trash_contractor_team_work_entry(uuid) from public,anon;
grant execute on function public.trash_contractor_team_work_entry(uuid) to authenticated;

-- Contractor can restore only their own side. The Worker-side lifecycle_state is untouched.
create or replace function public.restore_contractor_team_work_entry(p_entry_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_total numeric(24,4); v_payable_id uuid; v_worker_lifecycle text;
begin
  update public.worker_team_work_entries e
     set lifecycle_state='active', contractor_deleted_at=null, contractor_deleted_by=null, contractor_permanently_deleted_at=null, updated_at=now()
   where e.id=p_entry_id
     and (e.contractor_deleted_at is not null or e.lifecycle_state='trashed')
     and (e.contractor_permanently_deleted_at is null or exists(select 1 from public.contractor_team_work_entry_disputes d where d.work_entry_id=e.id and d.status='pending'))
     and exists(select 1 from public.contractor_teams t where t.id=e.team_id and t.leader_profile_id=(select auth.uid()))
  returning e.total,e.lifecycle_state into v_total,v_worker_lifecycle;
  if not found then return false; end if;

  update public.contractor_team_worker_payables
     set contractor_deleted_at=null, payable_amount=case when v_worker_lifecycle='active' then v_total else 0 end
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

-- Permanent removal is a Contractor-side tombstone, not a physical deletion.
-- This preserves the Worker record, versions, dispute evidence, and real payment audit.
create or replace function public.permanently_remove_contractor_team_work_entry(p_entry_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  update public.worker_team_work_entries e
     set contractor_deleted_at=coalesce(e.contractor_deleted_at,now()),
         contractor_deleted_by=coalesce(e.contractor_deleted_by,(select auth.uid())),
         contractor_permanently_deleted_at=now(),
         updated_at=now()
   where e.id=p_entry_id
     and (e.contractor_deleted_at is not null or e.lifecycle_state='trashed')
     and e.contractor_permanently_deleted_at is null
     and exists(select 1 from public.contractor_teams t where t.id=e.team_id and t.leader_profile_id=(select auth.uid()));
  if not found then return false; end if;
  update public.contractor_team_worker_payables set contractor_deleted_at=now(),payable_amount=0 where work_entry_id=p_entry_id;
  return true;
end;
$$;
revoke all on function public.permanently_remove_contractor_team_work_entry(uuid) from public,anon;
grant execute on function public.permanently_remove_contractor_team_work_entry(uuid) to authenticated;

-- Backward-compatible legacy RPC: never physically delete the canonical Worker entry.
create or replace function public.delete_worker_team_work_entry_permanently(p_entry_id uuid)
returns boolean language sql security definer set search_path='' as $$
  select public.permanently_remove_contractor_team_work_entry(p_entry_id);
$$;
revoke all on function public.delete_worker_team_work_entry_permanently(uuid) from public,anon;
grant execute on function public.delete_worker_team_work_entry_permanently(uuid) to authenticated;

-- Worker can challenge a Contractor-side deletion without losing or changing their entry.
create or replace function public.submit_contractor_team_work_entry_dispute(p_entry_id uuid,p_note text)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_team_id bigint; v_dispute_id uuid;
begin
  if (select auth.uid()) is null then raise exception 'Authentication required'; end if;
  if char_length(btrim(coalesce(p_note,''))) not between 1 and 2000 then
    raise exception 'Please explain why this is your real work';
  end if;
  select e.team_id into v_team_id
  from public.worker_team_work_entries e
  join public.worker_profiles wp on wp.id=e.worker_profile_id
  where e.id=p_entry_id
    and wp.profile_id=(select auth.uid())
    and e.contractor_deleted_at is not null;
  if v_team_id is null then raise exception 'This entry is not available for dispute'; end if;

  insert into public.contractor_team_work_entry_disputes(team_id,work_entry_id,worker_profile_id,note)
  values(v_team_id,p_entry_id,(select auth.uid()),btrim(p_note))
  on conflict (work_entry_id) where status='pending'
  do update set note=excluded.note,created_at=now()
  returning id into v_dispute_id;
  return v_dispute_id;
end;
$$;
revoke all on function public.submit_contractor_team_work_entry_dispute(uuid,text) from public,anon;
grant execute on function public.submit_contractor_team_work_entry_dispute(uuid,text) to authenticated;

create or replace function public.get_contractor_team_work_entry_disputes(p_team_number bigint)
returns table(work_entry_id uuid,note text,created_at timestamptz,worker_profile_id uuid)
language sql security definer stable set search_path='' as $$
  select d.work_entry_id,d.note,d.created_at,d.worker_profile_id
  from public.contractor_team_work_entry_disputes d
  join public.contractor_teams t on t.id=d.team_id
  where t.team_number=p_team_number and t.leader_profile_id=(select auth.uid())
    and d.status='pending'
  order by d.created_at desc;
$$;
revoke all on function public.get_contractor_team_work_entry_disputes(bigint) from public,anon;
grant execute on function public.get_contractor_team_work_entry_disputes(bigint) to authenticated;

-- Worker Trash remains worker-controlled. Contractor restoration/deletion uses separate RPCs.
create or replace function public.restore_worker_team_work_entry(p_entry_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_total numeric(24,4); v_contractor_deleted timestamptz; v_permanent timestamptz; v_payable_id uuid;
begin
  update public.worker_team_work_entries e
     set lifecycle_state='active',updated_at=now()
   where e.id=p_entry_id and e.lifecycle_state='trashed'
     and e.worker_profile_id in(select wp.id from public.worker_profiles wp where wp.profile_id=(select auth.uid()))
     and exists(select 1 from public.contractor_team_members m where m.team_id=e.team_id and m.profile_id=(select auth.uid()))
  returning e.total,e.contractor_deleted_at,e.contractor_permanently_deleted_at into v_total,v_contractor_deleted,v_permanent;
  if not found then return false; end if;
  if v_contractor_deleted is null and v_permanent is null then
    update public.contractor_team_worker_payables set payable_amount=v_total where work_entry_id=p_entry_id returning id into v_payable_id;
    if v_payable_id is not null then perform private.recalculate_contractor_team_payable(v_payable_id); end if;
  end if;
  return true;
end;
$$;
revoke all on function public.restore_worker_team_work_entry(uuid) from public,anon;
grant execute on function public.restore_worker_team_work_entry(uuid) to authenticated;

drop function if exists public.get_worker_team_work_trash(bigint);
create function public.get_worker_team_work_trash(p_team_number bigint)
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
      (t.leader_profile_id=(select auth.uid()) and (e.contractor_deleted_at is not null or e.lifecycle_state='trashed'))
      or (wp.profile_id=(select auth.uid())
          and exists(select 1 from public.contractor_team_members m where m.team_id=e.team_id and m.profile_id=(select auth.uid()))
          and e.lifecycle_state='trashed')
    )
  order by e.updated_at desc,e.id desc;
$$;revoke all on function public.get_worker_team_work_trash(bigint) from public,anon;
grant execute on function public.get_worker_team_work_trash(bigint) to authenticated;
revoke all on function public.get_worker_team_work_trash(bigint) from public,anon;
grant execute on function public.get_worker_team_work_trash(bigint) to authenticated;

-- Contractor active dashboard must not count entries hidden or permanently removed by its owner.
create or replace function public.get_contractor_team_work_totals(
  p_team_number bigint,p_day_start timestamptz,p_day_end timestamptz,
  p_week_start timestamptz,p_week_end timestamptz,p_month_start timestamptz,p_month_end timestamptz
)
returns table(daily_total numeric(24,4),weekly_total numeric(24,4),monthly_total numeric(24,4),lifetime_total numeric(24,4),entry_count bigint)
language sql security definer stable set search_path='' as $$
  select coalesce(sum(case when e.occurred_at>=p_day_start and e.occurred_at<p_day_end then e.total else 0 end),0)::numeric(24,4),
         coalesce(sum(case when e.occurred_at>=p_week_start and e.occurred_at<p_week_end then e.total else 0 end),0)::numeric(24,4),
         coalesce(sum(case when e.occurred_at>=p_month_start and e.occurred_at<p_month_end then e.total else 0 end),0)::numeric(24,4),
         coalesce(sum(e.total),0)::numeric(24,4),count(e.id)::bigint
  from public.worker_team_work_entries e join public.contractor_teams t on t.id=e.team_id
  where t.team_number=p_team_number and t.leader_profile_id=(select auth.uid())
    and e.lifecycle_state='active' and e.contractor_deleted_at is null
    and e.contractor_permanently_deleted_at is null;
$$;
revoke all on function public.get_contractor_team_work_totals(bigint,timestamptz,timestamptz,timestamptz,timestamptz,timestamptz,timestamptz) from public,anon;
grant execute on function public.get_contractor_team_work_totals(bigint,timestamptz,timestamptz,timestamptz,timestamptz,timestamptz,timestamptz) to authenticated;

create or replace function public.get_contractor_team_work_entries(p_team_number bigint)
returns table(id uuid,item_name text,size text[],quantity numeric,rate numeric,total numeric,special_note text,occurred_at timestamptz,updated_at timestamptz,worker_profile_id uuid,worker_display_name text,worker_username text),worker_avatar_url text
language sql security definer stable set search_path='' as $$
  select e.id,e.item_name,e.size,e.quantity,e.rate,e.total,e.special_note,e.occurred_at,e.updated_at,e.worker_profile_id,p.display_name,p.username,p.avatar_url
  from public.worker_team_work_entries e
  join public.contractor_teams t on t.id=e.team_id
  join public.worker_profiles wp on wp.id=e.worker_profile_id
  left join public.profiles p on p.id=wp.profile_id
  where t.team_number=p_team_number and t.leader_profile_id=(select auth.uid())
    and e.lifecycle_state='active' and e.contractor_deleted_at is null
    and e.contractor_permanently_deleted_at is null
  order by e.occurred_at desc,e.id desc limit 100;
$$;
revoke all on function public.get_contractor_team_work_entries(bigint) from public,anon;
grant execute on function public.get_contractor_team_work_entries(bigint) to authenticated;

-- Worker-side Trash also removes the active Contractor payable until either side restores.
create or replace function public.trash_worker_team_work_entry(p_entry_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_payable_id uuid;
begin
  update public.worker_team_work_entries e
     set lifecycle_state='trashed',updated_at=now()
   where e.id=p_entry_id and e.lifecycle_state='active'
     and e.worker_profile_id in(select wp.id from public.worker_profiles wp where wp.profile_id=(select auth.uid()))
     and exists(select 1 from public.contractor_team_members m where m.team_id=e.team_id and m.profile_id=(select auth.uid()));
  if not found then return false; end if;
  update public.contractor_team_worker_payables set payable_amount=0 where work_entry_id=p_entry_id returning id into v_payable_id;
  return true;
end;
$$;
revoke all on function public.trash_worker_team_work_entry(uuid) from public,anon;
grant execute on function public.trash_worker_team_work_entry(uuid) to authenticated;

-- Do not let a Worker edit recreate a Contractor payable while either side has the entry in Trash.
create or replace function private.sync_contractor_team_payable_after_work_update()
returns trigger language plpgsql security definer set search_path='' as $$
declare v_payable_id uuid;
begin
  if new.quantity is not distinct from old.quantity and new.rate is not distinct from old.rate then return new; end if;
  update public.contractor_team_worker_payables
     set quantity=new.quantity,
         worker_rate=new.rate,
         payable_amount=case when new.lifecycle_state='active' and new.contractor_deleted_at is null and new.contractor_permanently_deleted_at is null then new.total else 0 end
   where work_entry_id=new.id
   returning id into v_payable_id;
  if v_payable_id is not null and new.lifecycle_state='active' and new.contractor_deleted_at is null and new.contractor_permanently_deleted_at is null then
    perform private.recalculate_contractor_team_payable(v_payable_id);
  end if;
  return new;
end;
$$;
revoke all on function private.sync_contractor_team_payable_after_work_update() from public,anon,authenticated;
drop trigger if exists contractor_team_worker_payable_after_work_update on public.worker_team_work_entries;
create trigger contractor_team_worker_payable_after_work_update
after update of quantity,rate on public.worker_team_work_entries
for each row execute function private.sync_contractor_team_payable_after_work_update();

-- Hide zeroed invalid/trashed payables from the payment selector.
create or replace function public.get_contractor_team_worker_payables(p_team_number bigint,p_worker_profile_id uuid)
returns table(id uuid,payable_amount numeric(24,4),quantity numeric(18,4),worker_rate numeric(24,4),created_at timestamptz,work_entry_id uuid,remaining numeric(24,4))
language sql security definer stable set search_path='' as $$
  select py.id,py.payable_amount,py.quantity,py.worker_rate,py.created_at,py.work_entry_id,
    greatest(py.payable_amount-coalesce((select sum(pm.payable_applied_amount) from public.contractor_team_worker_payments pm where pm.payable_id=py.id and pm.deleted_at is null),0),0)::numeric(24,4)
  from public.contractor_team_worker_payables py
  join public.contractor_teams t on t.id=py.team_id
  where t.team_number=p_team_number and t.leader_profile_id=(select auth.uid())
    and py.worker_profile_id=p_worker_profile_id and py.payable_amount>0
    and exists(select 1 from public.worker_team_work_entries e where e.id=py.work_entry_id and e.lifecycle_state='active' and e.contractor_deleted_at is null and e.contractor_permanently_deleted_at is null)
  order by py.created_at desc;
$$;
revoke all on function public.get_contractor_team_worker_payables(bigint,uuid) from public,anon;
grant execute on function public.get_contractor_team_worker_payables(bigint,uuid) to authenticated;


-- Worker AI/history access keeps the worker's own original entry; contractor history excludes its own deletions.
create or replace function public.get_authorized_team_work_history(
  p_team_ids bigint[] default null,p_from timestamptz default null,p_to timestamptz default null,
  p_worker_name text default null,p_query text default null,p_cursor_occurred_at timestamptz default null,
  p_cursor_id uuid default null,p_entry_id uuid default null,p_page_size integer default 50
)
returns table(id uuid,team_id bigint,team_number bigint,team_name text,worker_profile_id uuid,
 worker_display_name text,worker_username text,item_name text,size text[],quantity numeric,rate numeric,
 total numeric,special_note text,occurred_at timestamptz,updated_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
declare
  v_uid uuid := (select auth.uid());
  v_worker_id uuid;
  v_authorized_team_ids bigint[];
  v_selected_team_ids bigint[];
begin
  if v_uid is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_page_size is null or p_page_size<1 or p_page_size>100 then raise exception 'Page size must be between 1 and 100' using errcode='22023'; end if;
  select wp.id into v_worker_id from public.worker_profiles wp where wp.profile_id=v_uid;
  select coalesce(array_agg(t.id order by t.id),'{}'::bigint[]) into v_authorized_team_ids
  from public.contractor_teams t
  where t.leader_profile_id=v_uid or exists(select 1 from public.contractor_team_members m where m.team_id=t.id and m.profile_id=v_uid);
  if p_team_ids is null then v_selected_team_ids:=v_authorized_team_ids;
  else
    if cardinality(p_team_ids)>50 then raise exception 'At most 50 Teams can be selected' using errcode='22023'; end if;
    if exists(select 1 from unnest(p_team_ids) requested(team_id) where not(requested.team_id=any(v_authorized_team_ids))) then raise exception 'One or more selected Teams are not accessible' using errcode='42501'; end if;
    select coalesce(array_agg(distinct requested.team_id),'{}'::bigint[]) into v_selected_team_ids from unnest(p_team_ids) requested(team_id);
  end if;
  return query
  select e.id,t.id,t.team_number,t.name,e.worker_profile_id,p.display_name,p.username,
    case when exists(select 1 from public.worker_team_work_entry_versions ver where ver.work_entry_id=e.id and ver.revision_no>1)
      then case when exists(select 1 from public.contractor_team_work_entry_reports rep where rep.work_entry_id=e.id) then e.item_name||' · REPORTED · Edited' else e.item_name||' · Edited' end
      else case when exists(select 1 from public.contractor_team_work_entry_reports rep where rep.work_entry_id=e.id) then e.item_name||' · REPORTED' else e.item_name end end,
    e.size,e.quantity,e.rate,e.total,e.special_note,e.occurred_at,e.updated_at
  from public.worker_team_work_entries e
  join public.contractor_teams t on t.id=e.team_id
  join public.worker_profiles wp on wp.id=e.worker_profile_id
  left join public.profiles p on p.id=wp.profile_id
  where e.team_id=any(v_selected_team_ids) and e.lifecycle_state='active'
    and (p_entry_id is null or e.id=p_entry_id)
    and ((t.leader_profile_id=v_uid and e.contractor_deleted_at is null and e.contractor_permanently_deleted_at is null)
      or (e.worker_profile_id=v_worker_id and exists(select 1 from public.contractor_team_members member_row where member_row.team_id=t.id and member_row.profile_id=v_uid)))
    and (p_worker_name is null or btrim(p_worker_name)='' or p.display_name ilike '%'||btrim(p_worker_name)||'%' or p.username ilike '%'||btrim(p_worker_name)||'%')
    and (p_query is null or btrim(p_query)='' or concat_ws(' ',p.display_name,p.username,t.name,e.item_name,array_to_string(e.size,' '),e.special_note) ilike '%'||btrim(p_query)||'%')
    and (p_from is null or e.occurred_at>=p_from) and (p_to is null or e.occurred_at<p_to)
    and (p_cursor_occurred_at is null or (e.occurred_at,e.id)<(p_cursor_occurred_at,p_cursor_id))
  order by e.occurred_at desc,e.id desc limit p_page_size+1;
end;
$$;
revoke all on function public.get_authorized_team_work_history(bigint[],timestamptz,timestamptz,text,text,timestamptz,uuid,uuid,integer) from public,anon;
grant execute on function public.get_authorized_team_work_history(bigint[],timestamptz,timestamptz,text,text,timestamptz,uuid,uuid,integer) to authenticated;

comment on column public.worker_team_work_entries.contractor_deleted_at is
  'Contractor-side reversible Trash timestamp; does not alter the Worker-owned lifecycle_state or original record.';
comment on column public.worker_team_work_entries.contractor_permanently_deleted_at is
  'Irreversible Contractor-side removal timestamp; original Worker record and evidence remain preserved.';
