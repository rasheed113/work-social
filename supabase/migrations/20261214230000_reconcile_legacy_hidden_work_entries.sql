-- Reconcile legacy "hide for me" Work Entry records with the current Trash lifecycle.
-- The only existing legacy markers were audited before this migration; these rows
-- are moved to Trash, never permanently deleted.

update public.work_entries e
set lifecycle_state = 'trashed'
where e.lifecycle_state = 'active'
  and exists (
    select 1
    from public.work_entry_hidden_for hidden
    join public.worker_profiles wp
      on wp.id = e.worker_profile_id
     and wp.profile_id = hidden.profile_id
    where hidden.work_entry_id = e.id
  );

-- Legacy hidden rows must be visible in the owner's Trash so they can be restored
-- or permanently removed through the existing, owner-checked RPCs.
drop policy if exists "Workers can view own trashed work entries" on public.work_entries;
create policy "Workers can view own trashed work entries"
  on public.work_entries
  for select
  to authenticated
  using (
    lifecycle_state = 'trashed'
    and worker_profile_id in (
      select wp.id
      from public.worker_profiles wp
      where wp.profile_id = (select auth.uid())
    )
  );

-- Preserve audit history for an owner's trashed entries, including legacy-hidden
-- entries. Active entries hidden through the legacy mechanism remain hidden.
drop policy if exists "Workers can view own work entry versions" on public.work_entry_versions;
create policy "Workers can view own work entry versions"
  on public.work_entry_versions
  for select
  to authenticated
  using (
    worker_profile_id in (
      select wp.id
      from public.worker_profiles wp
      where wp.profile_id = (select auth.uid())
    )
    and (
      not exists (
        select 1
        from public.work_entry_hidden_for hidden
        where hidden.work_entry_id = work_entry_versions.work_entry_id
          and hidden.profile_id = (select auth.uid())
      )
      or exists (
        select 1
        from public.work_entries entry
        where entry.id = work_entry_versions.work_entry_id
          and entry.lifecycle_state = 'trashed'
          and entry.worker_profile_id in (
            select wp.id
            from public.worker_profiles wp
            where wp.profile_id = (select auth.uid())
          )
      )
    )
  );

-- Restoring a legacy-hidden row must also remove its obsolete hide marker;
-- otherwise it would remain invisible in active History after restoration.
create or replace function public.restore_worker_work_entry(p_entry_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  restored_entry_id uuid;
begin
  update public.work_entries e
  set lifecycle_state = 'active',
      updated_at = now()
  where e.id = p_entry_id
    and e.lifecycle_state = 'trashed'
    and e.worker_profile_id in (
      select wp.id
      from public.worker_profiles wp
      where wp.profile_id = (select auth.uid())
    )
  returning e.id into restored_entry_id;

  if restored_entry_id is not null then
    delete from public.work_entry_hidden_for hidden
    where hidden.work_entry_id = restored_entry_id
      and hidden.profile_id = (select auth.uid());
  end if;

  return restored_entry_id;
end;
$$;

revoke all on function public.restore_worker_work_entry(uuid) from public, anon;
grant execute on function public.restore_worker_work_entry(uuid) to authenticated;

-- Keep dashboard totals consistent with History visibility. The lifecycle filter
-- remains in place, and the legacy marker is also excluded defensively.
create or replace function public.get_worker_work_totals(
  p_day_start timestamptz,
  p_day_end timestamptz,
  p_week_start timestamptz,
  p_week_end timestamptz,
  p_month_start timestamptz,
  p_month_end timestamptz
)
returns table (
  daily_personal_total numeric(24,4),
  daily_team_total numeric(24,4),
  daily_total numeric(24,4),
  weekly_personal_total numeric(24,4),
  weekly_team_total numeric(24,4),
  weekly_total numeric(24,4),
  monthly_personal_total numeric(24,4),
  monthly_team_total numeric(24,4),
  monthly_total numeric(24,4),
  lifetime_personal_total numeric(24,4),
  lifetime_team_total numeric(24,4),
  lifetime_total numeric(24,4)
)
language sql
security definer
stable
set search_path = ''
as $$
  with personal as (
    select
      coalesce(sum(e.total) filter (where e.occurred_at >= p_day_start and e.occurred_at < p_day_end), 0)::numeric(24,4) as daily_total,
      coalesce(sum(e.total) filter (where e.occurred_at >= p_week_start and e.occurred_at < p_week_end), 0)::numeric(24,4) as weekly_total,
      coalesce(sum(e.total) filter (where e.occurred_at >= p_month_start and e.occurred_at < p_month_end), 0)::numeric(24,4) as monthly_total,
      coalesce(sum(e.total), 0)::numeric(24,4) as lifetime_total
    from public.work_entries e
    join public.worker_profiles wp on wp.id = e.worker_profile_id
    where wp.profile_id = (select auth.uid())
      and e.lifecycle_state = 'active'
      and not exists (
        select 1
        from public.work_entry_hidden_for hidden
        where hidden.work_entry_id = e.id
          and hidden.profile_id = (select auth.uid())
      )
  ),
  team as (
    select
      coalesce(sum(e.total) filter (where e.occurred_at >= p_day_start and e.occurred_at < p_day_end), 0)::numeric(24,4) as daily_total,
      coalesce(sum(e.total) filter (where e.occurred_at >= p_week_start and e.occurred_at < p_week_end), 0)::numeric(24,4) as weekly_total,
      coalesce(sum(e.total) filter (where e.occurred_at >= p_month_start and e.occurred_at < p_month_end), 0)::numeric(24,4) as monthly_total,
      coalesce(sum(e.total), 0)::numeric(24,4) as lifetime_total
    from public.worker_team_work_entries e
    join public.worker_profiles wp on wp.id = e.worker_profile_id
    where wp.profile_id = (select auth.uid())
      and e.lifecycle_state = 'active'
  )
  select
    p.daily_total, t.daily_total, (p.daily_total + t.daily_total)::numeric(24,4),
    p.weekly_total, t.weekly_total, (p.weekly_total + t.weekly_total)::numeric(24,4),
    p.monthly_total, t.monthly_total, (p.monthly_total + t.monthly_total)::numeric(24,4),
    p.lifetime_total, t.lifetime_total, (p.lifetime_total + t.lifetime_total)::numeric(24,4)
  from personal p
  cross join team t;
$$;

revoke all on function public.get_worker_work_totals(timestamptz, timestamptz, timestamptz, timestamptz, timestamptz, timestamptz) from public, anon;
grant execute on function public.get_worker_work_totals(timestamptz, timestamptz, timestamptz, timestamptz, timestamptz, timestamptz) to authenticated;
