-- Authorized, paginated Team Work history for contractor owners and registered workers.
-- Owners can read entries for Teams they lead; workers can read only their own entries
-- for Teams where they are current members. Explicit Team IDs are always revalidated.

create or replace function public.get_authorized_team_work_history(
  p_team_ids bigint[] default null,
  p_from timestamptz default null,
  p_to timestamptz default null,
  p_worker_name text default null,
  p_query text default null,
  p_cursor_occurred_at timestamptz default null,
  p_cursor_id uuid default null,
  p_entry_id uuid default null,
  p_page_size integer default 50
)
returns table (
  id uuid,
  team_id bigint,
  team_number bigint,
  team_name text,
  worker_profile_id uuid,
  worker_display_name text,
  worker_username text,
  item_name text,
  size text[],
  quantity numeric,
  rate numeric,
  total numeric,
  special_note text,
  occurred_at timestamptz,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_worker_id uuid;
  v_authorized_team_ids bigint[];
  v_selected_team_ids bigint[];
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_page_size is null or p_page_size < 1 or p_page_size > 100 then
    raise exception 'Page size must be between 1 and 100' using errcode = '22023';
  end if;

  select wp.id into v_worker_id
  from public.worker_profiles wp
  where wp.profile_id = v_uid;

  select coalesce(array_agg(t.id order by t.id), '{}'::bigint[])
    into v_authorized_team_ids
  from public.contractor_teams t
  where t.leader_profile_id = v_uid
     or exists (
       select 1
       from public.contractor_team_members m
       where m.team_id = t.id
         and m.profile_id = v_uid
     );

  if p_team_ids is null then
    v_selected_team_ids := v_authorized_team_ids;
  else
    if cardinality(p_team_ids) > 50 then
      raise exception 'At most 50 Teams can be selected' using errcode = '22023';
    end if;
    if exists (
      select 1
      from unnest(p_team_ids) requested(team_id)
      where not (requested.team_id = any(v_authorized_team_ids))
    ) then
      raise exception 'One or more selected Teams are not accessible' using errcode = '42501';
    end if;
    select coalesce(array_agg(distinct requested.team_id), '{}'::bigint[])
      into v_selected_team_ids
    from unnest(p_team_ids) requested(team_id);
  end if;

  return query
  select
    e.id,
    t.id,
    t.team_number,
    t.name,
    e.worker_profile_id,
    p.display_name,
    p.username,
    case
      when exists (
        select 1 from public.worker_team_work_entry_versions ver
        where ver.work_entry_id = e.id and ver.revision_no > 1
      ) then
        case when exists (
          select 1 from public.contractor_team_work_entry_reports rep
          where rep.work_entry_id = e.id
        ) then e.item_name || ' · REPORTED · Edited'
        else e.item_name || ' · Edited' end
      else
        case when exists (
          select 1 from public.contractor_team_work_entry_reports rep
          where rep.work_entry_id = e.id
        ) then e.item_name || ' · REPORTED'
        else e.item_name end
    end,
    e.size,
    e.quantity,
    e.rate,
    e.total,
    e.special_note,
    e.occurred_at,
    e.updated_at
  from public.worker_team_work_entries e
  join public.contractor_teams t on t.id = e.team_id
  join public.worker_profiles wp on wp.id = e.worker_profile_id
  left join public.profiles p on p.id = wp.profile_id
  where e.team_id = any(v_selected_team_ids)
    and e.lifecycle_state = 'active'
    and (p_entry_id is null or e.id = p_entry_id)
    and (
      t.leader_profile_id = v_uid
      or (
        e.worker_profile_id = v_worker_id
        and exists (
          select 1 from public.contractor_team_members member_row
          where member_row.team_id = t.id
            and member_row.profile_id = v_uid
        )
      )
    )
    and (p_worker_name is null or btrim(p_worker_name) = ''
      or p.display_name ilike '%' || btrim(p_worker_name) || '%'
      or p.username ilike '%' || btrim(p_worker_name) || '%')
    and (p_query is null or btrim(p_query) = ''
      or concat_ws(' ', p.display_name, p.username, t.name, e.item_name,
        array_to_string(e.size, ' '), e.special_note) ilike '%' || btrim(p_query) || '%')
    and (p_from is null or e.occurred_at >= p_from)
    and (p_to is null or e.occurred_at < p_to)
    and (
      p_cursor_occurred_at is null
      or (e.occurred_at, e.id) < (p_cursor_occurred_at, p_cursor_id)
    )
  order by e.occurred_at desc, e.id desc
  limit p_page_size + 1;
end;
$function$;

revoke all on function public.get_authorized_team_work_history(bigint[], timestamptz, timestamptz, text, text, timestamptz, uuid, uuid, integer) from public, anon;
grant execute on function public.get_authorized_team_work_history(bigint[], timestamptz, timestamptz, text, text, timestamptz, uuid, uuid, integer) to authenticated;


-- Complete Team Finance history, including workers who have since left the Team.
-- This endpoint is contractor-owner only and paginates directly over payment rows.
create or replace function public.get_contractor_team_payment_history(
  p_team_ids bigint[] default null,
  p_worker_profile_id uuid default null,
  p_worker_name text default null,
  p_start timestamptz default null,
  p_end timestamptz default null,
  p_cursor_paid_at timestamptz default null,
  p_cursor_id uuid default null,
  p_page_size integer default 50
)
returns table (
  id uuid,
  team_id bigint,
  team_number bigint,
  team_name text,
  worker_profile_id uuid,
  worker_display_name text,
  worker_username text,
  amount numeric,
  payable_applied_amount numeric,
  advance_amount numeric,
  paid_at timestamptz,
  note text,
  payable_id uuid,
  payable_amount numeric,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_owned_team_ids bigint[];
  v_selected_team_ids bigint[];
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_start is null or p_end is null or p_start >= p_end then
    raise exception 'A valid Team Finance date range is required' using errcode = '22023';
  end if;
  if p_page_size is null or p_page_size < 1 or p_page_size > 100 then
    raise exception 'Page size must be between 1 and 100' using errcode = '22023';
  end if;

  select coalesce(array_agg(t.id order by t.id), '{}'::bigint[])
    into v_owned_team_ids
  from public.contractor_teams t
  where t.leader_profile_id = v_uid;

  if p_team_ids is null then
    v_selected_team_ids := v_owned_team_ids;
  else
    if cardinality(p_team_ids) > 50 then
      raise exception 'At most 50 Teams can be selected' using errcode = '22023';
    end if;
    if exists (
      select 1 from unnest(p_team_ids) requested(team_id)
      where not (requested.team_id = any(v_owned_team_ids))
    ) then
      raise exception 'One or more selected Teams are not owned by this contractor' using errcode = '42501';
    end if;
    select coalesce(array_agg(distinct requested.team_id), '{}'::bigint[])
      into v_selected_team_ids
    from unnest(p_team_ids) requested(team_id);
  end if;

  return query
  select
    pm.id,
    t.id,
    t.team_number,
    t.name,
    pm.worker_profile_id,
    p.display_name,
    p.username,
    pm.amount,
    pm.payable_applied_amount,
    pm.advance_amount,
    pm.paid_at,
    pm.note,
    pm.payable_id,
    py.payable_amount,
    pm.created_at
  from public.contractor_team_worker_payments pm
  join public.contractor_teams t on t.id = pm.team_id
  left join public.contractor_team_worker_payables py on py.id = pm.payable_id
  left join public.worker_profiles wp on wp.id = pm.worker_profile_id
  left join public.profiles p on p.id = wp.profile_id
  where pm.team_id = any(v_selected_team_ids)
    and t.leader_profile_id = v_uid
    and pm.deleted_at is null
    and pm.paid_at >= p_start
    and pm.paid_at < p_end
    and (p_worker_profile_id is null or pm.worker_profile_id = p_worker_profile_id)
    and (p_worker_name is null or btrim(p_worker_name) = ''
      or p.display_name ilike '%' || btrim(p_worker_name) || '%'
      or p.username ilike '%' || btrim(p_worker_name) || '%')
    and (
      p_cursor_paid_at is null
      or (pm.paid_at, pm.id) < (p_cursor_paid_at, p_cursor_id)
    )
  order by pm.paid_at desc, pm.id desc
  limit p_page_size + 1;
end;
$function$;

revoke all on function public.get_contractor_team_payment_history(bigint[], uuid, text, timestamptz, timestamptz, timestamptz, uuid, integer) from public, anon;
grant execute on function public.get_contractor_team_payment_history(bigint[], uuid, text, timestamptz, timestamptz, timestamptz, uuid, integer) to authenticated;


-- Support owner-wide Team history ordering and multi-Team payment pagination.
create index if not exists worker_team_work_entries_history_idx
  on public.worker_team_work_entries (team_id, lifecycle_state, occurred_at desc, id desc);

create index if not exists contractor_team_worker_payments_team_paid_idx
  on public.contractor_team_worker_payments (team_id, paid_at desc, id desc)
  where deleted_at is null;
