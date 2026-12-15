-- Hide permanently removed Team Work from Contractor Trash without changing Worker-owned Trash.
create or replace function public.get_worker_team_work_trash(p_team_number bigint)
returns table(
  id uuid,
  item_name text,
  size text[],
  quantity numeric,
  rate numeric,
  total numeric,
  special_note text,
  occurred_at timestamptz,
  updated_at timestamptz,
  worker_profile_id uuid,
  worker_display_name text,
  worker_username text,
  worker_avatar_url text
)
language sql
security definer
stable
set search_path=''
as $$
  select
    e.id,
    e.item_name,
    e.size,
    e.quantity,
    e.rate,
    e.total,
    e.special_note,
    e.occurred_at,
    e.updated_at,
    e.worker_profile_id,
    p.display_name,
    p.username,
    p.avatar_url
  from public.worker_team_work_entries e
  join public.contractor_teams t on t.id=e.team_id
  join public.worker_profiles wp on wp.id=e.worker_profile_id
  left join public.profiles p on p.id=wp.profile_id
  where t.team_number=p_team_number
    and (
      (
        t.leader_profile_id=(select auth.uid())
        and (e.contractor_deleted_at is not null or e.lifecycle_state='trashed')
        and e.contractor_permanently_deleted_at is null
      )
      or (
        wp.profile_id=(select auth.uid())
        and exists(
          select 1
          from public.contractor_team_members m
          where m.team_id=e.team_id
            and m.profile_id=(select auth.uid())
        )
        and e.lifecycle_state='trashed'
      )
    )
  order by e.updated_at desc,e.id desc;
$$;

revoke all on function public.get_worker_team_work_trash(bigint) from public,anon;
grant execute on function public.get_worker_team_work_trash(bigint) to authenticated;
