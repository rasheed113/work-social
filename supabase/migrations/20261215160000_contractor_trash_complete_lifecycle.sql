-- Complete the Contractor personal Trash lifecycle without changing active work semantics.
-- Preserve the team scope on every soft-delete snapshot so Team-scoped Trash can read it.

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
    occurred_at, special_note, deleted_at, team_id
  ) values (
    old.id, old.profile_id, old.item_name, old.size, old.pieces, old.rate_per_piece,
    old.commission_type, old.commission_value, old.commission_mode,
    old.commission_per_piece, old.actual_rate_per_piece, old.total,
    old.occurred_at, old.special_note, now(), old.team_id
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
    team_id = excluded.team_id;

  return old;
end;
$$;

revoke all on function public.move_contractor_work_entry_to_trash() from public, anon;
grant execute on function public.move_contractor_work_entry_to_trash() to authenticated;

-- Restore is atomic: insert the original id and fields, then remove its Trash snapshot.
-- SECURITY INVOKER keeps the existing table grants and RLS policies in force.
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

  select t.*
    into v_entry
  from public.contractor_work_entry_trash t
  where t.id = p_entry_id
    and t.profile_id = v_uid
  for update;

  if not found then
    return false;
  end if;

  if v_entry.team_id is not null and not exists (
    select 1
    from public.contractor_teams t
    where t.id = v_entry.team_id
      and t.leader_profile_id = v_uid
  ) then
    raise exception 'Team not found or access denied';
  end if;

  insert into public.contractor_work_entries (
    id, profile_id, item_name, size, pieces, rate_per_piece,
    commission_type, commission_value, commission_mode,
    commission_per_piece, actual_rate_per_piece, total,
    occurred_at, special_note, team_id
  ) values (
    v_entry.id, v_entry.profile_id, v_entry.item_name, v_entry.size,
    v_entry.pieces, v_entry.rate_per_piece, v_entry.commission_type,
    v_entry.commission_value, v_entry.commission_mode,
    v_entry.commission_per_piece, v_entry.actual_rate_per_piece,
    v_entry.total, v_entry.occurred_at, v_entry.special_note, v_entry.team_id
  );

  delete from public.contractor_work_entry_trash
  where id = v_entry.id
    and profile_id = v_uid;

  if not found then
    raise exception 'Trash entry changed before restore completed';
  end if;

  return true;
end;
$$;

revoke all on function public.restore_contractor_work_entry_from_trash(uuid) from public, anon;
grant execute on function public.restore_contractor_work_entry_from_trash(uuid) to authenticated;

-- Permanent removal only targets the authenticated contractor's own Trash snapshot.
create or replace function public.permanently_delete_contractor_work_entry_from_trash(p_entry_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  delete from public.contractor_work_entry_trash
  where id = p_entry_id
    and profile_id = v_uid;

  return found;
end;
$$;

revoke all on function public.permanently_delete_contractor_work_entry_from_trash(uuid) from public, anon;
grant execute on function public.permanently_delete_contractor_work_entry_from_trash(uuid) to authenticated;
