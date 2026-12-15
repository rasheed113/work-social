-- Durable WhatsApp-style status and call history foundation.
-- Status rows are visible only while active; expiry is database-derived and enforced by RLS.
create table if not exists public.work_social_statuses (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  text_content text,
  media_path text,
  media_type text not null default 'text' check (media_type in ('text','image','video')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  constraint work_social_statuses_content_check check (
    (media_type = 'text' and nullif(btrim(text_content), '') is not null and media_path is null)
    or (media_type in ('image','video') and media_path is not null)
  )
);
create index if not exists work_social_statuses_active_idx
  on public.work_social_statuses (expires_at desc, created_at desc);
create index if not exists work_social_statuses_owner_idx
  on public.work_social_statuses (profile_id, created_at desc);

create or replace function public.set_work_social_status_created_at()
returns trigger
language plpgsql
set search_path = ''
as $status_created_at$
begin
  new.created_at := now();
  new.expires_at := new.created_at + interval '24 hours';
  return new;
end;
$status_created_at$;
drop trigger if exists set_work_social_status_created_at on public.work_social_statuses;
create trigger set_work_social_status_created_at
before insert on public.work_social_statuses
for each row execute function public.set_work_social_status_created_at();

create table if not exists public.work_social_status_views (
  id uuid primary key default gen_random_uuid(),
  status_id uuid not null references public.work_social_statuses(id) on delete cascade,
  viewer_id uuid not null references public.profiles(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  constraint work_social_status_views_unique unique (status_id, viewer_id)
);
create index if not exists work_social_status_views_status_idx
  on public.work_social_status_views (status_id, viewed_at desc);

create or replace function public.set_work_social_status_viewed_at()
returns trigger
language plpgsql
set search_path = ''
as $status_viewed_at$
begin
  new.viewed_at := now();
  return new;
end;
$status_viewed_at$;
drop trigger if exists set_work_social_status_viewed_at on public.work_social_status_views;
create trigger set_work_social_status_viewed_at
before insert on public.work_social_status_views
for each row execute function public.set_work_social_status_viewed_at();

alter table public.work_social_statuses enable row level security;
alter table public.work_social_status_views enable row level security;

-- Status audience: accepted friends and followers only. Private owners are friends-only.
-- Block relationships in either direction always deny access.
-- This helper reads another profile's privacy setting without exposing user_settings.
create or replace function private.can_view_work_social_status(p_owner uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
set row_security = 'off'
as $status_visibility$
declare
  v_viewer uuid := auth.uid();
  v_private boolean := false;
begin
  if v_viewer is null or p_owner is null then
    return false;
  end if;
  if v_viewer = p_owner then
    return true;
  end if;
  if public.is_blocked_between(v_viewer, p_owner) then
    return false;
  end if;

  select coalesce(us.is_private_account, false)
    into v_private
    from public.user_settings us
   where us.profile_id = p_owner;

  -- Status is never public: a viewer must be an accepted friend or an
  -- active follower of the status owner. Private owners are friends-only.
  if coalesce(v_private, false) then
    return exists (
      select 1
        from public.friends f
       where (f.profile_a_id = v_viewer and f.profile_b_id = p_owner)
          or (f.profile_b_id = v_viewer and f.profile_a_id = p_owner)
    );
  end if;

  return exists (
    select 1
      from public.friends f
     where (f.profile_a_id = v_viewer and f.profile_b_id = p_owner)
        or (f.profile_b_id = v_viewer and f.profile_a_id = p_owner)
  ) or exists (
    select 1
      from public.follows follow_edge
     where follow_edge.follower_id = v_viewer
       and follow_edge.following_id = p_owner
  );
end;
$status_visibility$;

revoke all on function private.can_view_work_social_status(uuid) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.can_view_work_social_status(uuid) to authenticated;

drop policy if exists "active statuses visible to signed-in users" on public.work_social_statuses;
create policy "active statuses visible to signed-in users"
on public.work_social_statuses for select to authenticated
using (expires_at > now() and private.can_view_work_social_status(profile_id));

drop policy if exists "users create own statuses" on public.work_social_statuses;
create policy "users create own statuses"
on public.work_social_statuses for insert to authenticated
with check (profile_id = (select auth.uid()) and (media_path is null or split_part(media_path, '/', 1) = (select auth.uid())::text));

drop policy if exists "users delete own statuses" on public.work_social_statuses;
create policy "users delete own statuses"
on public.work_social_statuses for delete to authenticated
using (profile_id = (select auth.uid()));

drop policy if exists "status owner and viewer can read views" on public.work_social_status_views;
create policy "status owner and viewer can read views"
on public.work_social_status_views for select to authenticated
using (
  viewer_id = (select auth.uid())
  or exists (
    select 1 from public.work_social_statuses s
    where s.id = work_social_status_views.status_id
      and s.profile_id = (select auth.uid())
  )
);

drop policy if exists "users mark active statuses seen once" on public.work_social_status_views;
create policy "users mark active statuses seen once"
on public.work_social_status_views for insert to authenticated
with check (
  viewer_id = (select auth.uid())
  and exists (
    select 1 from public.work_social_statuses s
    where s.id = work_social_status_views.status_id
      and s.profile_id <> (select auth.uid())
      and s.expires_at > now()
      and private.can_view_work_social_status(s.profile_id)
  )
);

grant select, insert, delete on public.work_social_statuses to authenticated;
grant select, insert on public.work_social_status_views to authenticated;

-- Private media bucket. Objects are readable only while their status row is active
-- and visible through the status table's RLS policy.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('work-social-status-media', 'work-social-status-media', false, 52428800, array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public = false, file_size_limit = 52428800,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "status owners upload own media" on storage.objects;
create policy "status owners upload own media"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'work-social-status-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "active status media visible to authorized viewers" on storage.objects;
create policy "active status media visible to authorized viewers"
on storage.objects for select to authenticated
using (
  bucket_id = 'work-social-status-media'
  and exists (
    select 1 from public.work_social_statuses s
    where s.media_path = storage.objects.name
      and s.expires_at > now()
      and private.can_view_work_social_status(s.profile_id)
  )
);

drop policy if exists "status owners delete own media" on storage.objects;
create policy "status owners delete own media"
on storage.objects for delete to authenticated
using (
  bucket_id = 'work-social-status-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

-- Call history is separate from ephemeral call_signals. One row is created per
-- actual WebRTC attempt and transitioned as offer/answer/hangup/reject events occur.
create table if not exists public.call_sessions (
  id uuid primary key default gen_random_uuid(),
  call_id uuid not null unique,
  -- Keep the historical conversation identifier without cascading history deletion.
  conversation_id uuid not null,
  caller_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('audio','video')),
  status text not null default 'ringing' check (status in ('ringing','connected','missed','rejected','ended','failed')),
  started_at timestamptz not null default now(),
  connected_at timestamptz,
  ended_at timestamptz,
  duration_seconds integer generated always as (
    case when connected_at is not null and ended_at is not null
      then greatest(0, floor(extract(epoch from (ended_at - connected_at)))::integer)
      else null end
  ) stored,
  constraint call_sessions_distinct_participants check (caller_id <> recipient_id),
  constraint call_sessions_end_after_start check (ended_at is null or ended_at >= started_at)
);
create index if not exists call_sessions_caller_started_idx on public.call_sessions (caller_id, started_at desc);
create index if not exists call_sessions_recipient_started_idx on public.call_sessions (recipient_id, started_at desc);

create or replace function public.set_call_session_started_at()
returns trigger
language plpgsql
set search_path = ''
as $call_started_at$
begin
  new.started_at := now();
  return new;
end;
$call_started_at$;
drop trigger if exists set_call_session_started_at on public.call_sessions;
create trigger set_call_session_started_at
before insert on public.call_sessions
for each row execute function public.set_call_session_started_at();

create or replace function public.guard_call_session_insert()
returns trigger
language plpgsql
set search_path = ''
as $call_insert$
begin
  if new.status <> 'ringing' or new.connected_at is not null or new.ended_at is not null then
    raise exception 'A call session must begin as a ringing attempt';
  end if;
  return new;
end;
$call_insert$;
drop trigger if exists guard_call_session_insert on public.call_sessions;
create trigger guard_call_session_insert
before insert on public.call_sessions
for each row execute function public.guard_call_session_insert();

alter table public.call_sessions enable row level security;

drop policy if exists "call participants read call history" on public.call_sessions;
create policy "call participants read call history"
on public.call_sessions for select to authenticated
using ((select auth.uid()) in (caller_id, recipient_id));

drop policy if exists "caller creates own call session" on public.call_sessions;
create policy "caller creates own call session"
on public.call_sessions for insert to authenticated
with check (
  caller_id = (select auth.uid())
  and exists (select 1 from public.conversation_members cm where cm.conversation_id = call_sessions.conversation_id and cm.profile_id = caller_id)
  and exists (select 1 from public.conversation_members cm where cm.conversation_id = call_sessions.conversation_id and cm.profile_id = recipient_id)
);

drop policy if exists "call participants update call lifecycle" on public.call_sessions;
create policy "call participants update call lifecycle"
on public.call_sessions for update to authenticated
using ((select auth.uid()) in (caller_id, recipient_id))
with check ((select auth.uid()) in (caller_id, recipient_id));

grant select, insert, update on public.call_sessions to authenticated;

create or replace function public.guard_call_session_lifecycle()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.call_id is distinct from old.call_id
    or new.conversation_id is distinct from old.conversation_id
    or new.caller_id is distinct from old.caller_id
    or new.recipient_id is distinct from old.recipient_id
    or new.kind is distinct from old.kind
    or new.started_at is distinct from old.started_at then
    raise exception 'Call identity fields are immutable';
  end if;
  -- Repeated lifecycle notifications are idempotent.
  if new.status = old.status then
    return old;
  end if;

  if old.status in ('missed','rejected','ended','failed') then
    raise exception 'A finished call cannot be changed';
  end if;

  if old.status = 'ringing' and new.status not in ('connected','missed','rejected','ended','failed') then
    raise exception 'Invalid call transition from ringing';
  end if;
  if old.status = 'connected' and new.status not in ('ended','failed') then
    raise exception 'Invalid call transition from connected';
  end if;
  if new.status = 'rejected' and auth.uid() is not null and auth.uid() <> old.recipient_id then
    raise exception 'Only the call recipient can reject a call';
  end if;

  if old.connected_at is not null and new.connected_at is distinct from old.connected_at then
    raise exception 'Call connection timestamp is immutable';
  end if;
  if old.ended_at is not null and new.ended_at is distinct from old.ended_at then
    raise exception 'Call end timestamp is immutable';
  end if;
  if new.status <> 'connected' and old.connected_at is null and new.connected_at is not null then
    raise exception 'Only a connected call can set its connection timestamp';
  end if;
  if new.status not in ('missed','rejected','ended','failed') and new.ended_at is not null then
    raise exception 'Only a finished call can set its end timestamp';
  end if;

  if new.status = 'connected' then
    new.connected_at := coalesce(old.connected_at, now());
  end if;
  if new.status in ('missed','rejected','ended','failed') then
    new.ended_at := coalesce(old.ended_at, now());
  end if;
  return new;
end;
$$;
drop trigger if exists guard_call_session_lifecycle on public.call_sessions;
create trigger guard_call_session_lifecycle
before update on public.call_sessions
for each row execute function public.guard_call_session_lifecycle();

do $status_publication$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'work_social_statuses') then
    alter publication supabase_realtime add table public.work_social_statuses;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'work_social_status_views') then
    alter publication supabase_realtime add table public.work_social_status_views;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'call_sessions') then
    alter publication supabase_realtime add table public.call_sessions;
  end if;
end;
$status_publication$;

-- Expired statuses are immediately hidden by their server-stamped expires_at and
-- the SELECT RLS policy. Keep their media rows intact rather than deleting
-- Storage metadata directly (which would leave binary objects orphaned).
-- Unanswered real call attempts are marked missed after the 45-second ring window.
do $$
begin
  if exists (select 1 from cron.job where jobname = 'work-social-expire-unanswered-calls') then
    perform cron.unschedule('work-social-expire-unanswered-calls');
  end if;
  perform cron.schedule(
    'work-social-expire-unanswered-calls',
    '* * * * *',
    $calljob$update public.call_sessions set status = 'missed', ended_at = now() where status = 'ringing' and started_at <= now() - interval '45 seconds';$calljob$
  );
end;
$$;
