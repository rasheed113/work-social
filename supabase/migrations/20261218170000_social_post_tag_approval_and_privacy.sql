-- Social post tagging with owner-controlled privacy and recipient approval.
alter table public.user_settings
  add column if not exists tag_privacy text not null default 'everyone'
  check (tag_privacy in ('everyone','friends','followers','off'));

create table if not exists public.post_tags (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  tagged_profile_id uuid not null references public.profiles(id) on delete cascade,
  tagged_by_profile_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','hidden')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  unique (post_id, tagged_profile_id),
  check (tagged_profile_id <> tagged_by_profile_id)
);

create index if not exists post_tags_profile_status_idx
  on public.post_tags(tagged_profile_id, status, created_at desc);
create index if not exists post_tags_post_status_idx
  on public.post_tags(post_id, status);

alter table public.post_tags enable row level security;
revoke all on public.post_tags from anon, authenticated;
grant select on public.post_tags to authenticated;

drop policy if exists post_tags_read_own_or_accepted on public.post_tags;
create policy post_tags_read_own_or_accepted on public.post_tags
for select to authenticated
using (
  tagged_profile_id = auth.uid()
  or tagged_by_profile_id = auth.uid()
  or (
    status = 'accepted'
    and exists (select 1 from public.posts p where p.id = post_tags.post_id)
  )
);

alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications add constraint notifications_type_check check (type = any (array[
  'like','comment','comment_reply','mention_post','mention_comment','follow','message',
  'friend_request','friend_accept','attendance_reminder','team_invitation',
  'contractor_work_entry_report','marketplace_availability_check','post_tag_request'
]));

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
  where p.id <> auth.uid()
    and auth.uid() is not null
    and not public.is_blocked_between(auth.uid(), p.id)
    and coalesce(s.tag_privacy, 'everyone') <> 'off'
    and (
      coalesce(s.tag_privacy, 'everyone') = 'everyone'
      or (
        coalesce(s.tag_privacy, 'everyone') = 'friends'
        and exists (
          select 1 from public.friends f
          where f.profile_a_id = least(auth.uid(), p.id)
            and f.profile_b_id = greatest(auth.uid(), p.id)
        )
      )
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
grant execute on function public.get_tag_eligible_profiles() to authenticated;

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
begin
  if v_actor is null then raise exception 'Authentication required'; end if;
  if not exists (select 1 from public.posts p where p.id = p_post_id and p.profile_id = v_actor) then
    raise exception 'Only the post owner can tag people';
  end if;

  foreach v_target in array coalesce(p_tagged_profile_ids, array[]::uuid[]) loop
    if v_target is null or v_target = v_actor then continue; end if;
    if public.is_blocked_between(v_actor, v_target) then raise exception 'You cannot tag a blocked profile'; end if;
    select coalesce(s.tag_privacy, 'everyone') into v_privacy
    from public.user_settings s where s.profile_id = v_target;
    if not found then v_privacy := 'everyone'; end if;

    if v_privacy = 'off' then raise exception 'This person has turned tagging off'; end if;
    if v_privacy = 'friends' and not exists (
      select 1 from public.friends f
      where (f.profile_a_id = least(v_actor, v_target) and f.profile_b_id = greatest(v_actor, v_target))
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

create or replace function public.respond_to_post_tag(p_post_tag_id uuid, p_accept boolean)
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
  update public.post_tags
    set status = case when p_accept then 'accepted' else 'hidden' end,
        responded_at = now()
    where id = p_post_tag_id
      and tagged_profile_id = auth.uid()
      and status = 'pending'
    returning status into v_status;
  if v_status is null then raise exception 'Tag request is no longer pending'; end if;
  return v_status;
end;
$function$;

revoke all on function public.request_post_tags(uuid, uuid[]) from public, anon;
revoke all on function public.respond_to_post_tag(uuid, boolean) from public, anon;
grant execute on function public.request_post_tags(uuid, uuid[]) to authenticated;
grant execute on function public.respond_to_post_tag(uuid, boolean) to authenticated;
