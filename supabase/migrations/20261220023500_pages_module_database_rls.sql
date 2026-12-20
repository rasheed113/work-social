-- Work Social Pages module: database foundation, row-level security, and audit trail.
-- This migration is committed for review only. It is NOT applied to the linked production database.

begin;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to anon, authenticated;

create table public.pages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  slug text unique,
  category text not null check (category in ('Contractor', 'Shop', 'Job', 'Community')),
  bio text,
  profile_photo_url text,
  cover_photo_url text,
  location text,
  whatsapp text,
  rate numeric check (rate is null or rate >= 0),
  settings jsonb not null default
    '{"post_approval":true,"reviews_enabled":true,"comments_enabled":true,"who_can_publish":"admin_editor"}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pages_settings_shape_check check (
    jsonb_typeof(settings) = 'object'
    and coalesce(jsonb_typeof(settings -> 'post_approval') = 'boolean', false)
    and coalesce(jsonb_typeof(settings -> 'reviews_enabled') = 'boolean', false)
    and coalesce(jsonb_typeof(settings -> 'comments_enabled') = 'boolean', false)
    and coalesce(jsonb_typeof(settings -> 'who_can_publish') = 'string', false)
  )
);

create unique index pages_slug_case_insensitive_uidx
  on public.pages (lower(slug))
  where slug is not null;

create table public.page_members (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'editor')),
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint page_members_page_user_key unique (page_id, user_id)
);

create unique index page_members_one_owner_per_page_uidx
  on public.page_members (page_id)
  where role = 'owner';

create index page_members_user_page_idx on public.page_members (user_id, page_id);

create table public.page_posts (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  content text not null default '',
  media_urls text[] not null default '{}'::text[],
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'published')),
  rejection_reason text,
  created_at timestamptz not null default now(),
  constraint page_posts_content_or_media_check check (
    nullif(btrim(content), '') is not null or cardinality(media_urls) > 0
  )
);

create index page_posts_feed_idx
  on public.page_posts (page_id, status, created_at desc);

create index page_posts_author_created_idx
  on public.page_posts (author_id, created_at desc);

create table public.page_followers (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint page_followers_page_user_key unique (page_id, user_id)
);

create index page_followers_user_page_idx on public.page_followers (user_id, page_id);

create table public.page_reviews (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  reviewer_id uuid not null references auth.users(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  constraint page_reviews_page_reviewer_key unique (page_id, reviewer_id)
);

create index page_reviews_page_created_idx
  on public.page_reviews (page_id, created_at desc);

create table public.page_showcase (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  title text not null,
  description text,
  image_url text,
  price numeric check (price is null or price >= 0),
  created_at timestamptz not null default now()
);

create index page_showcase_page_created_idx
  on public.page_showcase (page_id, created_at desc);

create table public.page_audit_log (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_user_id uuid,
  target_post_id uuid,
  reason text,
  old_value jsonb,
  new_value jsonb,
  created_at timestamptz not null default now()
);

create index page_audit_log_page_created_idx
  on public.page_audit_log (page_id, created_at desc);

-- RLS helpers live in a non-exposed schema. They only inspect the current caller.
create or replace function private.page_has_role(p_page_id uuid, p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
set row_security = off
as $function$
  select auth.uid() is not null
    and exists (
      select 1
      from public.page_members pm
      where pm.page_id = p_page_id
        and pm.user_id = auth.uid()
        and pm.role = any (p_roles)
    );
$function$;

create or replace function private.page_can_publish(p_page_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
set row_security = off
as $function$
  select auth.uid() is not null
    and exists (
      select 1
      from public.pages p
      where p.id = p_page_id
        and p.is_active
        and (
          p.owner_id = auth.uid()
          or (
            p.settings ->> 'who_can_publish' = 'admin_editor'
            and exists (
              select 1
              from public.page_members pm
              where pm.page_id = p.id
                and pm.user_id = auth.uid()
                and pm.role in ('admin', 'editor')
            )
          )
        )
    );
$function$;

-- Initial page owner is always materialized as the single owner membership.
create or replace function private.add_page_owner_member()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
set row_security = off
as $function$
begin
  insert into public.page_members (page_id, user_id, role, invited_by)
  values (new.id, new.owner_id, 'owner', new.owner_id);
  return new;
end;
$function$;

-- Keep the timestamp server-managed; owner transfer is synchronized atomically.
create or replace function private.prepare_page_update()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
set row_security = off
as $function$
begin
  new.updated_at := now();
  return new;
end;
$function$;

create or replace function private.audit_page_update()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
set row_security = off
as $function$
begin
  if old.owner_id is distinct from new.owner_id then
    update public.page_members
      set role = 'admin'
      where page_id = new.id
        and role = 'owner'
        and user_id <> new.owner_id;

    insert into public.page_members (page_id, user_id, role, invited_by)
    values (new.id, new.owner_id, 'owner', coalesce(auth.uid(), old.owner_id))
    on conflict (page_id, user_id)
    do update set role = 'owner', invited_by = coalesce(auth.uid(), old.owner_id);

    insert into public.page_audit_log (
      page_id, actor_id, action, target_user_id, old_value, new_value
    )
    values (
      new.id,
      auth.uid(),
      'ownership_transferred',
      new.owner_id,
      jsonb_build_object('owner_id', old.owner_id),
      jsonb_build_object('owner_id', new.owner_id)
    );
  end if;

  if old.settings is distinct from new.settings then
    insert into public.page_audit_log (
      page_id, actor_id, action, old_value, new_value
    )
    values (
      new.id, auth.uid(), 'settings_changed', old.settings, new.settings
    );
  end if;

  return new;
end;
$function$;

-- Prevent clients from demoting/removing the actual owner membership directly.
create or replace function private.guard_page_owner_membership()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
set row_security = off
as $function$
declare
  v_current_owner uuid;
begin
  -- Cascading FK actions and trusted trigger-driven ownership transfers must not be blocked.
  if pg_trigger_depth() > 1 then
    if tg_op = 'DELETE' then return old; else return new; end if;
  end if;

  select p.owner_id into v_current_owner
  from public.pages p
  where p.id = old.page_id;

  if tg_op = 'DELETE' then
    if old.role = 'owner' and v_current_owner = old.user_id then
      raise exception 'Transfer page ownership before removing the owner membership';
    end if;
    return old;
  end if;

  if old.role = 'owner'
     and v_current_owner = old.user_id
     and new.role <> 'owner' then
    raise exception 'Transfer page ownership before changing the owner role';
  end if;

  if new.role = 'owner' and v_current_owner is distinct from new.user_id then
    raise exception 'Only the page owner can hold the owner role';
  end if;

  return new;
end;
$function$;

create or replace function private.audit_page_member_role_change()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
set row_security = off
as $function$
begin
  if old.role is distinct from new.role then
    insert into public.page_audit_log (
      page_id, actor_id, action, target_user_id, old_value, new_value
    )
    values (
      new.page_id,
      auth.uid(),
      'member_role_changed',
      new.user_id,
      jsonb_build_object('role', old.role),
      jsonb_build_object('role', new.role)
    );
  end if;
  return new;
end;
$function$;

create or replace function private.prepare_page_post()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
set row_security = off
as $function$
declare
  v_settings jsonb;
begin
  if auth.uid() is null or new.author_id <> auth.uid() then
    raise exception 'Page post author must be the authenticated user';
  end if;

  select p.settings into v_settings
  from public.pages p
  where p.id = new.page_id and p.is_active;

  if not found then
    raise exception 'Page is unavailable';
  end if;

  if new.status <> 'pending' then
    raise exception 'New page posts must enter through the pending workflow';
  end if;

  if coalesce((v_settings ->> 'post_approval')::boolean, true) = false then
    new.status := 'published';
  end if;

  return new;
end;
$function$;

create or replace function private.audit_page_post_delete()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
set row_security = off
as $function$
begin
  -- Ignore posts removed as part of deleting their parent page; there is no page left to audit.
  if exists (select 1 from public.pages p where p.id = old.page_id) then
    insert into public.page_audit_log (
      page_id, actor_id, action, target_post_id, old_value
    )
    values (
      old.page_id, auth.uid(), 'post_removed', old.id, to_jsonb(old)
    );
  end if;
  return old;
end;
$function$;

-- PostgreSQL grants EXECUTE to PUBLIC on newly created functions by default.
-- Revoke only the Pages functions created by this migration. The shared private
-- schema also contains existing Work Social helpers; never revoke their grants.
revoke all on function private.page_has_role(uuid, text[]) from public, anon, authenticated;
revoke all on function private.page_can_publish(uuid) from public, anon, authenticated;
revoke all on function private.add_page_owner_member() from public, anon, authenticated;
revoke all on function private.prepare_page_update() from public, anon, authenticated;
revoke all on function private.audit_page_update() from public, anon, authenticated;
revoke all on function private.guard_page_owner_membership() from public, anon, authenticated;
revoke all on function private.audit_page_member_role_change() from public, anon, authenticated;
revoke all on function private.prepare_page_post() from public, anon, authenticated;
revoke all on function private.audit_page_post_delete() from public, anon, authenticated;

grant execute on function private.page_has_role(uuid, text[]) to anon, authenticated;
grant execute on function private.page_can_publish(uuid) to authenticated;

create trigger pages_add_owner_member_after_insert
  after insert on public.pages
  for each row execute function private.add_page_owner_member();

create trigger pages_prepare_update_before
  before update on public.pages
  for each row execute function private.prepare_page_update();

create trigger pages_audit_update_after
  after update on public.pages
  for each row execute function private.audit_page_update();

create trigger page_members_guard_owner_before
  before update or delete on public.page_members
  for each row execute function private.guard_page_owner_membership();

create trigger page_members_audit_role_after
  after update on public.page_members
  for each row execute function private.audit_page_member_role_change();

create trigger page_posts_prepare_insert_before
  before insert on public.page_posts
  for each row execute function private.prepare_page_post();

create trigger page_posts_audit_delete_after
  after delete on public.page_posts
  for each row execute function private.audit_page_post_delete();

-- Enable RLS on every Pages table.
alter table public.pages enable row level security;
alter table public.page_members enable row level security;
alter table public.page_posts enable row level security;
alter table public.page_followers enable row level security;
alter table public.page_reviews enable row level security;
alter table public.page_showcase enable row level security;
alter table public.page_audit_log enable row level security;

-- Pages: active pages are public; inactive pages remain visible to their owner.
create policy pages_public_active_or_owner_select on public.pages
  for select to anon, authenticated
  using (
    is_active
    or owner_id = (select auth.uid())
    or private.page_has_role(id, array['owner']::text[])
  );

create policy pages_owner_insert on public.pages
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy pages_owner_update on public.pages
  for update to authenticated
  using (
    owner_id = (select auth.uid())
    or private.page_has_role(id, array['owner']::text[])
  )
  with check (
    owner_id = (select auth.uid())
    or private.page_has_role(id, array['owner']::text[])
  );

create policy pages_owner_delete on public.pages
  for delete to authenticated
  using (
    owner_id = (select auth.uid())
    or private.page_has_role(id, array['owner']::text[])
  );

-- Membership is publicly readable; only the owner manages admin/editor roles.
create policy page_members_public_select on public.page_members
  for select to anon, authenticated
  using (true);

create policy page_members_owner_insert on public.page_members
  for insert to authenticated
  with check (
    private.page_has_role(page_id, array['owner']::text[])
    and role in ('admin', 'editor')
    and invited_by = (select auth.uid())
  );

create policy page_members_owner_update on public.page_members
  for update to authenticated
  using (private.page_has_role(page_id, array['owner']::text[]))
  with check (
    private.page_has_role(page_id, array['owner']::text[])
    and role in ('admin', 'editor')
  );

create policy page_members_owner_delete on public.page_members
  for delete to authenticated
  using (private.page_has_role(page_id, array['owner']::text[]));

-- Public feed sees approved/published posts; pending and rejected posts are role-limited.
create policy page_posts_visible_select on public.page_posts
  for select to anon, authenticated
  using (
    (
      status in ('approved', 'published')
      and exists (
        select 1 from public.pages p
        where p.id = page_posts.page_id and p.is_active
      )
    )
    or (
      status = 'pending'
      and private.page_has_role(page_id, array['owner', 'admin', 'editor']::text[])
    )
    or (
      status = 'rejected'
      and private.page_has_role(page_id, array['owner', 'admin']::text[])
    )
  );

create policy page_posts_member_insert on public.page_posts
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and private.page_can_publish(page_id)
  );

create policy page_posts_owner_admin_update on public.page_posts
  for update to authenticated
  using (private.page_has_role(page_id, array['owner', 'admin']::text[]))
  with check (private.page_has_role(page_id, array['owner', 'admin']::text[]));

create policy page_posts_author_owner_admin_delete on public.page_posts
  for delete to authenticated
  using (
    author_id = (select auth.uid())
    or private.page_has_role(page_id, array['owner', 'admin']::text[])
  );

-- Followers can be read publicly, but each user controls only their own follow row.
create policy page_followers_public_select on public.page_followers
  for select to anon, authenticated
  using (true);

create policy page_followers_self_insert on public.page_followers
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy page_followers_self_delete on public.page_followers
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- Reviews are visible publicly only while enabled; owner/admin retain moderation visibility.
create policy page_reviews_enabled_select on public.page_reviews
  for select to anon, authenticated
  using (
    private.page_has_role(page_id, array['owner', 'admin']::text[])
    or exists (
      select 1 from public.pages p
      where p.id = page_reviews.page_id
        and p.is_active
        and p.settings ->> 'reviews_enabled' = 'true'
    )
  );

create policy page_reviews_self_insert on public.page_reviews
  for insert to authenticated
  with check (
    reviewer_id = (select auth.uid())
    and exists (
      select 1 from public.pages p
      where p.id = page_reviews.page_id
        and p.is_active
        and p.settings ->> 'reviews_enabled' = 'true'
    )
  );

create policy page_reviews_self_or_owner_delete on public.page_reviews
  for delete to authenticated
  using (
    reviewer_id = (select auth.uid())
    or private.page_has_role(page_id, array['owner']::text[])
  );

-- Showcase is public on active pages; page team roles maintain its content.
create policy page_showcase_public_select on public.page_showcase
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.pages p
      where p.id = page_showcase.page_id
        and (
          p.is_active
          or private.page_has_role(p.id, array['owner', 'admin', 'editor']::text[])
        )
    )
  );

create policy page_showcase_member_insert on public.page_showcase
  for insert to authenticated
  with check (
    private.page_has_role(page_id, array['owner', 'admin', 'editor']::text[])
  );

create policy page_showcase_member_update on public.page_showcase
  for update to authenticated
  using (private.page_has_role(page_id, array['owner', 'admin', 'editor']::text[]))
  with check (private.page_has_role(page_id, array['owner', 'admin', 'editor']::text[]));

create policy page_showcase_member_delete on public.page_showcase
  for delete to authenticated
  using (private.page_has_role(page_id, array['owner', 'admin', 'editor']::text[]));

-- Audit records are read-only to owner/admin. No client INSERT policy or INSERT grant exists.
create policy page_audit_log_owner_admin_select on public.page_audit_log
  for select to authenticated
  using (private.page_has_role(page_id, array['owner', 'admin']::text[]));

-- Explicit least-privilege Data API grants.
revoke all privileges on table
  public.pages,
  public.page_members,
  public.page_posts,
  public.page_followers,
  public.page_reviews,
  public.page_showcase,
  public.page_audit_log
from anon, authenticated;

grant select on table
  public.pages,
  public.page_members,
  public.page_posts,
  public.page_followers,
  public.page_reviews,
  public.page_showcase
to anon, authenticated;

grant insert (owner_id, name, slug, category, bio, profile_photo_url, cover_photo_url, location, whatsapp, rate)
  on public.pages to authenticated;
grant update (owner_id, name, slug, category, bio, profile_photo_url, cover_photo_url, location, whatsapp, rate, settings, is_active)
  on public.pages to authenticated;
grant delete on public.pages to authenticated;

grant insert (page_id, user_id, role, invited_by) on public.page_members to authenticated;
grant update (role) on public.page_members to authenticated;
grant delete on public.page_members to authenticated;

grant insert (page_id, author_id, content, media_urls) on public.page_posts to authenticated;
grant update (status, rejection_reason) on public.page_posts to authenticated;
grant delete on public.page_posts to authenticated;

grant insert (page_id, user_id) on public.page_followers to authenticated;
grant delete on public.page_followers to authenticated;

grant insert (page_id, reviewer_id, rating, comment) on public.page_reviews to authenticated;
grant delete on public.page_reviews to authenticated;

grant insert (page_id, title, description, image_url, price) on public.page_showcase to authenticated;
grant update (title, description, image_url, price) on public.page_showcase to authenticated;
grant delete on public.page_showcase to authenticated;

grant select on public.page_audit_log to authenticated;

commit;
