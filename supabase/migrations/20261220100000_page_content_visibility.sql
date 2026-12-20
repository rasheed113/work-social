-- Page post and Showcase visibility, ownership-aware editing, and RLS enforcement.
-- Review-only migration for PR #285. Do not apply to production without approval.

begin;

alter table public.page_posts
  add column visibility text not null default 'public'
  check (visibility in ('public', 'followers', 'private'));

alter table public.page_showcase
  add column visibility text not null default 'public'
  check (visibility in ('public', 'followers', 'private')),
  add column created_by uuid references auth.users(id) on delete cascade;

-- Existing Showcase records remain public and are attributed to their Page owner.
update public.page_showcase ps
set created_by = p.owner_id
from public.pages p
where p.id = ps.page_id
  and ps.created_by is null;

alter table public.page_showcase
  alter column created_by set not null;

create index page_posts_visibility_feed_idx
  on public.page_posts (page_id, visibility, status, created_at desc);

create index page_showcase_visibility_feed_idx
  on public.page_showcase (page_id, visibility, created_at desc);

-- SECURITY DEFINER avoids recursive RLS evaluation while checking membership/follows.
create or replace function private.page_content_visible(
  p_page_id uuid,
  p_visibility text,
  p_creator_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
set row_security = off
as $function$
  select case
    -- "Only Me" is strict: even other Page team members cannot read it.
    when p_visibility = 'private' then
      auth.uid() is not null and p_creator_id = auth.uid()
    when private.page_has_role(p_page_id, array['owner', 'admin', 'editor']::text[]) then true
    when p_visibility = 'public' then true
    when p_visibility = 'followers' then
      auth.uid() is not null
      and exists (
        select 1
        from public.page_followers pf
        where pf.page_id = p_page_id
          and pf.user_id = auth.uid()
      )
    else false
  end;
$function$;

revoke all on function private.page_content_visible(uuid, text, uuid) from public;
grant execute on function private.page_content_visible(uuid, text, uuid) to anon, authenticated;

-- Prevent clients from assigning another user as the Showcase creator or transferring ownership.
create or replace function private.guard_page_showcase_creator()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $function$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is null or new.created_by is distinct from auth.uid() then
      raise exception 'Showcase creator must be the authenticated user';
    end if;
  elsif old.created_by is distinct from new.created_by then
    raise exception 'Showcase creator cannot be changed';
  end if;
  return new;
end;
$function$;

revoke all on function private.guard_page_showcase_creator() from public, anon, authenticated;
create trigger page_showcase_guard_creator_before
  before insert or update on public.page_showcase
  for each row execute function private.guard_page_showcase_creator();

-- Replace the former all-public feed policy with visibility-aware access.
drop policy if exists page_posts_visible_select on public.page_posts;
create policy page_posts_visible_select on public.page_posts
  for select to anon, authenticated
  using (
    (
      status in ('approved', 'published')
      and exists (
        select 1 from public.pages p
        where p.id = page_posts.page_id
          and p.is_active
      )
      and private.page_content_visible(page_id, visibility, author_id)
    )
    or (
      status = 'pending'
      and (
        private.page_has_role(page_id, array['owner', 'admin', 'editor']::text[])
        or author_id = (select auth.uid())
      )
    )
    or (
      status = 'rejected'
      and (
        private.page_has_role(page_id, array['owner', 'admin']::text[])
        or author_id = (select auth.uid())
      )
    )
  );

-- Authors can edit their own post text/privacy; Page managers can edit all Page posts.
drop policy if exists page_posts_author_or_manager_update on public.page_posts;
create policy page_posts_author_or_manager_update on public.page_posts
  for update to authenticated
  using (
    author_id = (select auth.uid())
    or private.page_has_role(page_id, array['owner', 'admin', 'editor']::text[])
  )
  with check (
    author_id = (select auth.uid())
    or private.page_has_role(page_id, array['owner', 'admin', 'editor']::text[])
  );

-- Showcase rows are filtered by the same three privacy choices.
drop policy if exists page_showcase_public_select on public.page_showcase;
create policy page_showcase_visibility_select on public.page_showcase
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.pages p
      where p.id = page_showcase.page_id
        and p.is_active
    )
    and private.page_content_visible(page_id, visibility, created_by)
  );

-- Keep existing page-team insert/delete rules. created_by is written by the authenticated client.
grant insert (page_id, title, description, image_url, price, visibility, created_by)
  on public.page_showcase to authenticated;

-- Existing grant already allows title/description/image/price updates; add visibility.
grant update (title, description, image_url, price, visibility)
  on public.page_showcase to authenticated;

-- Post edit fields are explicitly granted; approval status remains governed by its existing grant/policy.
grant update (content, media_urls, visibility)
  on public.page_posts to authenticated;

commit;
