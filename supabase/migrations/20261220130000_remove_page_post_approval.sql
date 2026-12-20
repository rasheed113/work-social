-- Remove the Page post approval workflow. Existing pending/approved content is preserved and published.
-- Review-only migration for PR #285. Do not apply to production without explicit approval.

begin;

-- The Pages foundation migration required post_approval in this JSON shape.
alter table public.pages drop constraint if exists pages_settings_shape_check;
update public.pages
set settings = (settings - 'post_approval') || jsonb_build_object('who_can_publish', 'admin_editor')
where settings ? 'post_approval' or coalesce(settings ->> 'who_can_publish', '') <> 'admin_editor';

-- New Pages must not inherit the removed approval setting either.
alter table public.pages
  alter column settings set default
  '{"reviews_enabled": true, "comments_enabled": true, "who_can_publish": "admin_editor"}'::jsonb;

alter table public.pages
  add constraint pages_settings_shape_check check (
    jsonb_typeof(settings) = 'object'
    and coalesce(jsonb_typeof(settings -> 'reviews_enabled') = 'boolean', false)
    and coalesce(jsonb_typeof(settings -> 'comments_enabled') = 'boolean', false)
    and coalesce(jsonb_typeof(settings -> 'who_can_publish') = 'string', false)
    and settings ->> 'who_can_publish' = 'admin_editor'
  );

-- Keep every existing post row and its content/media. Pending and previously approved posts become visible.
update public.page_posts
set status = 'published'
where status in ('pending', 'approved');

alter table public.page_posts
  alter column status set default 'published';

alter table public.page_posts
  drop constraint if exists page_posts_status_check;

alter table public.page_posts
  add constraint page_posts_status_check
  check (status in ('published', 'rejected'));

-- Publishing eligibility is always Owner/Admin/Editor. No setting or approval step is consulted.
create or replace function private.prepare_page_post()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
set row_security = off
as $function$
begin
  if auth.uid() is null or new.author_id <> auth.uid() then
    raise exception 'Page post author must be the authenticated user';
  end if;

  if not private.page_can_publish(new.page_id) then
    raise exception 'Only Page owners, admins and editors can publish posts';
  end if;

  if not exists (
    select 1 from public.pages p
    where p.id = new.page_id and p.is_active
  ) then
    raise exception 'Page is unavailable';
  end if;

  new.status := 'published';
  return new;
end;
$function$;

-- This function is trigger-only; client roles must not call it as an RPC.
revoke all on function private.prepare_page_post() from public, anon, authenticated;

-- Public feed contains published posts only. Rejected legacy rows remain stored, not exposed.
drop policy if exists page_posts_visible_select on public.page_posts;
create policy page_posts_visible_select on public.page_posts
  for select to anon, authenticated
  using (
    status = 'published'
    and exists (
      select 1 from public.pages p
      where p.id = page_posts.page_id and p.is_active
    )
    and private.page_content_visible(page_id, visibility, author_id)
  );

commit;
