-- Restrict post-tag candidates to the actor's existing social graph and add owner-approved Tag Me requests.
-- Tag Me means requesting permission to display another user's post on the requester's own timeline.

create or replace function public.get_tag_eligible_profiles()
returns table(id uuid, display_name text, avatar_url text)
language sql
stable
security definer
set search_path = pg_catalog, public
set row_security = off
as $function$
  select p.id, p.display_name, p.avatar_url
  from public.profiles p
  left join public.user_settings s on s.profile_id = p.id
  where auth.uid() is not null
    and p.id <> auth.uid()
    and not public.is_blocked_between(auth.uid(), p.id)
    and exists (
      select 1 from public.friends f
      where f.profile_a_id = least(auth.uid(), p.id)
        and f.profile_b_id = greatest(auth.uid(), p.id)
    )
    and coalesce(s.tag_privacy, 'everyone') <> 'off'
    and (
      coalesce(s.tag_privacy, 'everyone') in ('everyone', 'friends')
      or (
        coalesce(s.tag_privacy, 'everyone') = 'followers'
        and exists (
          select 1 from public.follows f
          where f.follower_id = auth.uid() and f.following_id = p.id
        )
      )
    )
  order by p.display_name nulls last, p.id;
$function$;

create or replace function public.get_post_tag_everyone_profiles()
returns table(id uuid, display_name text, avatar_url text)
language sql
stable
security definer
set search_path = pg_catalog, public
set row_security = off
as $function$
  select distinct p.id, p.display_name, p.avatar_url
  from public.profiles p
  left join public.user_settings s on s.profile_id = p.id
  where auth.uid() is not null
    and p.id <> auth.uid()
    and not public.is_blocked_between(auth.uid(), p.id)
    and (
      exists (
        select 1 from public.friends f
        where f.profile_a_id = least(auth.uid(), p.id)
          and f.profile_b_id = greatest(auth.uid(), p.id)
      )
      or exists (
        select 1 from public.follows f
        where (f.follower_id = auth.uid() and f.following_id = p.id)
           or (f.follower_id = p.id and f.following_id = auth.uid())
      )
    )
    and coalesce(s.tag_privacy, 'everyone') <> 'off'
    and (
      coalesce(s.tag_privacy, 'everyone') in ('everyone', 'friends')
      or (
        coalesce(s.tag_privacy, 'everyone') = 'followers'
        and exists (
          select 1 from public.follows f
          where f.follower_id = auth.uid() and f.following_id = p.id
        )
      )
    )
  order by p.display_name nulls last, p.id;
$function$;

revoke all on function public.get_tag_eligible_profiles() from public, anon;
revoke all on function public.get_post_tag_everyone_profiles() from public, anon;
grant execute on function public.get_tag_eligible_profiles() to authenticated;
grant execute on function public.get_post_tag_everyone_profiles() to authenticated;

create or replace function public.request_post_tags(p_post_id uuid, p_tagged_profile_ids uuid[])
returns uuid[]
language plpgsql
security definer
set search_path = pg_catalog, public
set row_security = off
as $function$
declare
  v_actor uuid := auth.uid();
  v_target uuid;
  v_privacy text;
  v_inserted uuid;
  v_results uuid[] := array[]::uuid[];
  v_in_social_graph boolean;
begin
  if v_actor is null then raise exception 'Authentication required'; end if;
  if not exists (select 1 from public.posts p where p.id = p_post_id and p.profile_id = v_actor) then
    raise exception 'Only the post owner can tag people';
  end if;

  foreach v_target in array coalesce(p_tagged_profile_ids, array[]::uuid[]) loop
    if v_target is null or v_target = v_actor then continue; end if;
    if public.is_blocked_between(v_actor, v_target) then raise exception 'You cannot tag a blocked profile'; end if;

    select
      exists (
        select 1 from public.friends f
        where f.profile_a_id = least(v_actor, v_target)
          and f.profile_b_id = greatest(v_actor, v_target)
      )
      or exists (
        select 1 from public.follows f
        where (f.follower_id = v_actor and f.following_id = v_target)
           or (f.follower_id = v_target and f.following_id = v_actor)
      )
    into v_in_social_graph;
    if not coalesce(v_in_social_graph, false) then
      raise exception 'You can tag only friends and followers';
    end if;

    select coalesce(s.tag_privacy, 'everyone') into v_privacy
    from public.user_settings s where s.profile_id = v_target;
    if not found then v_privacy := 'everyone'; end if;

    if v_privacy = 'off' then raise exception 'This person has turned tagging off'; end if;
    if v_privacy = 'friends' and not exists (
      select 1 from public.friends f
      where f.profile_a_id = least(v_actor, v_target)
        and f.profile_b_id = greatest(v_actor, v_target)
    ) then raise exception 'This person allows tags from friends only'; end if;
    if v_privacy = 'followers' and not exists (
      select 1 from public.follows f where f.follower_id = v_actor and f.following_id = v_target
    ) then raise exception 'This person allows tags from followers only'; end if;

    insert into public.post_tags(post_id, tagged_profile_id, tagged_by_profile_id, status)
    values (p_post_id, v_target, v_actor, 'pending')
    on conflict (post_id, tagged_profile_id) do nothing
    returning id into v_inserted;

    if v_inserted is not null then
      v_results := array_append(v_results, v_inserted);
      perform public.create_notification(
        v_target, v_actor, 'post_tag_request', p_post_id, null,
        jsonb_build_object('post_tag_id', v_inserted)
      );
    end if;
    v_inserted := null;
  end loop;
  return v_results;
end;
$function$;

revoke all on function public.request_post_tags(uuid, uuid[]) from public, anon;
grant execute on function public.request_post_tags(uuid, uuid[]) to authenticated;

create table if not exists public.post_timeline_tag_requests (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  requester_profile_id uuid not null references public.profiles(id) on delete cascade,
  post_owner_profile_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint post_timeline_tag_requests_unique unique (post_id, requester_profile_id),
  constraint post_timeline_tag_requests_not_owner check (requester_profile_id <> post_owner_profile_id)
);

create index if not exists post_timeline_tag_requests_requester_idx
  on public.post_timeline_tag_requests(requester_profile_id, status, created_at desc);
create index if not exists post_timeline_tag_requests_owner_idx
  on public.post_timeline_tag_requests(post_owner_profile_id, status, created_at desc);

alter table public.post_timeline_tag_requests enable row level security;
revoke all on public.post_timeline_tag_requests from anon, authenticated;
grant select on public.post_timeline_tag_requests to authenticated;

drop policy if exists post_timeline_tag_requests_read_accepted_own on public.post_timeline_tag_requests;
create policy post_timeline_tag_requests_read_accepted_own
  on public.post_timeline_tag_requests for select to authenticated
  using (
    requester_profile_id = (select auth.uid())
    and status = 'accepted'
    and exists (
      select 1 from public.posts p
      where p.id = post_timeline_tag_requests.post_id
    )
  );

alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications add constraint notifications_type_check check (type = any (array[
  'like','comment','comment_reply','mention_post','mention_comment','follow','message',
  'friend_request','friend_accept','attendance_reminder','team_invitation',
  'contractor_work_entry_report','marketplace_availability_check','post_tag_request',
  'post_timeline_tag_request'
]));

create or replace function public.request_post_timeline_tag(p_post_id uuid)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
set row_security = off
as $function$
declare
  v_actor uuid := auth.uid();
  v_owner uuid;
  v_privacy text;
  v_request_id uuid;
begin
  if v_actor is null then raise exception 'Authentication required'; end if;

  select p.profile_id, p.privacy into v_owner, v_privacy
  from public.posts p
  where p.id = p_post_id;

  if not found then raise exception 'Post not found'; end if;
  if v_owner = v_actor then raise exception 'You cannot Tag Me on your own post'; end if;
  if public.is_blocked_between(v_actor, v_owner) then raise exception 'This post is unavailable'; end if;

  if v_privacy = 'private' or (
    v_privacy = 'friends' and not exists (
      select 1 from public.friends f
      where f.profile_a_id = least(v_actor, v_owner)
        and f.profile_b_id = greatest(v_actor, v_owner)
    )
  ) then
    raise exception 'You do not have permission to request this post';
  end if;

  insert into public.post_timeline_tag_requests(post_id, requester_profile_id, post_owner_profile_id, status)
  values (p_post_id, v_actor, v_owner, 'pending')
  on conflict (post_id, requester_profile_id) do update
    set status = 'pending', created_at = now(), responded_at = null
    where public.post_timeline_tag_requests.status = 'rejected'
  returning id into v_request_id;

  if v_request_id is null then
    if exists (
      select 1 from public.post_timeline_tag_requests r
      where r.post_id = p_post_id and r.requester_profile_id = v_actor and r.status = 'accepted'
    ) then raise exception 'This post is already on your timeline'; end if;
    raise exception 'Your Tag Me request is already pending';
  end if;

  perform public.create_notification(
    v_owner, v_actor, 'post_timeline_tag_request', p_post_id, null,
    jsonb_build_object('timeline_tag_request_id', v_request_id)
  );
  return v_request_id;
end;
$function$;

create or replace function public.respond_to_post_timeline_tag(p_request_id uuid, p_accept boolean)
returns text
language plpgsql
security definer
set search_path = pg_catalog, public
set row_security = off
as $function$
declare
  v_status text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;

  update public.post_timeline_tag_requests
    set status = case when p_accept then 'accepted' else 'rejected' end,
        responded_at = now()
    where id = p_request_id
      and post_owner_profile_id = auth.uid()
      and status = 'pending'
    returning status into v_status;

  if v_status is null then raise exception 'Tag Me request is no longer pending'; end if;
  return v_status;
end;
$function$;

revoke all on function public.request_post_timeline_tag(uuid) from public, anon;
revoke all on function public.respond_to_post_timeline_tag(uuid, boolean) from public, anon;
grant execute on function public.request_post_timeline_tag(uuid) to authenticated;
grant execute on function public.respond_to_post_timeline_tag(uuid, boolean) to authenticated;
