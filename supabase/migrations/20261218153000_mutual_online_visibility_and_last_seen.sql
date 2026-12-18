-- Mutual online visibility and persistent Last Seen.
-- Users can see status only when both the viewer and the target have visibility enabled.

alter table public.user_settings
  add column if not exists show_online_status boolean not null default true;

create table if not exists public.user_presence (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  last_seen_at timestamptz not null default now()
);

alter table public.user_presence enable row level security;
revoke all on public.user_presence from anon, authenticated;
grant select on public.user_presence to authenticated;

create or replace function public.can_view_presence(p_viewer_id uuid, p_target_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
set row_security = off
as $function$
  select auth.uid() = p_viewer_id
    and p_target_id is not null
    and coalesce((
      select settings.show_online_status
      from public.user_settings settings
      where settings.profile_id = p_viewer_id
    ), true)
    and coalesce((
      select settings.show_online_status
      from public.user_settings settings
      where settings.profile_id = p_target_id
    ), true)
    and not public.is_blocked_between(p_viewer_id, p_target_id);
$function$;

revoke all on function public.can_view_presence(uuid, uuid) from public, anon;
grant execute on function public.can_view_presence(uuid, uuid) to authenticated;

drop policy if exists user_presence_select_mutual_visibility on public.user_presence;
create policy user_presence_select_mutual_visibility
on public.user_presence
for select
to authenticated
using (public.can_view_presence(auth.uid(), profile_id));

create or replace function public.touch_my_presence()
returns timestamptz
language plpgsql
security definer
set search_path = pg_catalog, public
set row_security = off
as $function$
declare
  v_user_id uuid := auth.uid();
  v_visible boolean := true;
  v_last_seen timestamptz;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select coalesce(settings.show_online_status, true)
    into v_visible
  from public.user_settings settings
  where settings.profile_id = v_user_id;

  if not found then
    v_visible := true;
  end if;

  if not v_visible then
    delete from public.user_presence where profile_id = v_user_id;
    return null;
  end if;

  insert into public.user_presence(profile_id, last_seen_at)
  values (v_user_id, now())
  on conflict (profile_id)
  do update set last_seen_at = excluded.last_seen_at
  returning last_seen_at into v_last_seen;

  return v_last_seen;
end;
$function$;

revoke all on function public.touch_my_presence() from public, anon;
grant execute on function public.touch_my_presence() to authenticated;

create or replace function public.get_visible_presence(p_profile_ids uuid[])
returns table(profile_id uuid, last_seen_at timestamptz)
language sql
stable
security definer
set search_path = pg_catalog, public
set row_security = off
as $function$
  select requested.profile_id, presence.last_seen_at
  from unnest(coalesce(p_profile_ids, array[]::uuid[])) as requested(profile_id)
  left join public.user_presence presence
    on presence.profile_id = requested.profile_id
  where public.can_view_presence(auth.uid(), requested.profile_id);
$function$;

revoke all on function public.get_visible_presence(uuid[]) from public, anon;
grant execute on function public.get_visible_presence(uuid[]) to authenticated;

create or replace function public.clear_hidden_user_presence()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
set row_security = off
as $function$
begin
  if new.show_online_status = false then
    delete from public.user_presence where profile_id = new.profile_id;
  end if;
  return new;
end;
$function$;

drop trigger if exists clear_hidden_user_presence on public.user_settings;
create trigger clear_hidden_user_presence
after insert or update of show_online_status on public.user_settings
for each row execute function public.clear_hidden_user_presence();

-- Remove legacy global Presence policies. Call-related policies remain untouched.
drop policy if exists "authenticated users can publish global presence" on realtime.messages;
drop policy if exists "authenticated users can receive global presence" on realtime.messages;
drop policy if exists "users can publish own presence" on realtime.messages;
drop policy if exists "users can read own and peer presence" on realtime.messages;

-- Make the persistent presence table available to Realtime Postgres Changes.
do $publication$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'user_presence'
     ) then
    execute 'alter publication supabase_realtime add table public.user_presence';
  end if;
end;
$publication$;
