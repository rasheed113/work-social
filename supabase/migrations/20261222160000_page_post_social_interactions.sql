begin;

-- Page post social interactions are isolated from Home post and Marketplace data.
create table if not exists public.page_post_reactions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.page_posts(id) on delete cascade,
  profile_id uuid not null references auth.users(id) on delete cascade,
  reaction text not null check (reaction in ('like', 'love', 'haha', 'wow', 'sad', 'angry')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint page_post_reactions_post_profile_key unique (post_id, profile_id)
);
create index if not exists page_post_reactions_post_idx on public.page_post_reactions(post_id);

create table if not exists public.page_post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.page_posts(id) on delete cascade,
  page_id uuid not null references public.pages(id) on delete cascade,
  profile_id uuid not null references auth.users(id) on delete cascade,
  parent_comment_id uuid references public.page_post_comments(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists page_post_comments_post_created_idx
  on public.page_post_comments(post_id, created_at asc);
create index if not exists page_post_comments_parent_idx
  on public.page_post_comments(parent_comment_id, created_at asc);

create or replace function private.prepare_page_post_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
set row_security = off
as $function$
declare
  expected_page_id uuid;
  parent_post_id uuid;
  parent_parent_id uuid;
begin
  select pp.page_id into expected_page_id
  from public.page_posts pp
  where pp.id = new.post_id;

  if expected_page_id is null or expected_page_id <> new.page_id then
    raise exception 'Page comment must reference the Page that owns the post';
  end if;

  if new.parent_comment_id is not null then
    select c.post_id, c.parent_comment_id
      into parent_post_id, parent_parent_id
    from public.page_post_comments c
    where c.id = new.parent_comment_id;

    if parent_post_id is distinct from new.post_id or parent_parent_id is not null then
      raise exception 'Replies must belong to the same Page post and may only be one level deep';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$function$;

drop trigger if exists page_post_comments_prepare_before on public.page_post_comments;
create trigger page_post_comments_prepare_before
  before insert or update of post_id, page_id, parent_comment_id, content
  on public.page_post_comments
  for each row execute function private.prepare_page_post_comment();

create table if not exists public.page_post_comment_reactions (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.page_post_comments(id) on delete cascade,
  profile_id uuid not null references auth.users(id) on delete cascade,
  reaction text not null check (reaction in ('like', 'dislike', 'angry', 'love', 'sad', 'laugh')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint page_post_comment_reactions_comment_profile_key unique (comment_id, profile_id)
);
create index if not exists page_post_comment_reactions_comment_idx
  on public.page_post_comment_reactions(comment_id);

alter table public.page_post_reactions enable row level security;
alter table public.page_post_comments enable row level security;
alter table public.page_post_comment_reactions enable row level security;

drop policy if exists page_post_reactions_visible_select on public.page_post_reactions;
create policy page_post_reactions_visible_select on public.page_post_reactions
  for select to anon, authenticated
  using (exists (
    select 1 from public.page_posts pp
    join public.pages p on p.id = pp.page_id
    where pp.id = page_post_reactions.post_id
      and pp.status in ('approved', 'published')
      and p.is_active
      and private.page_content_visible(pp.page_id, pp.visibility, pp.author_id)
  ));

drop policy if exists page_post_reactions_self_insert on public.page_post_reactions;
create policy page_post_reactions_self_insert on public.page_post_reactions
  for insert to authenticated
  with check (
    profile_id = (select auth.uid())
    and exists (
      select 1 from public.page_posts pp
      join public.pages p on p.id = pp.page_id
      where pp.id = page_post_reactions.post_id
        and pp.status in ('approved', 'published')
        and p.is_active
        and private.page_content_visible(pp.page_id, pp.visibility, pp.author_id)
    )
  );

drop policy if exists page_post_reactions_self_update on public.page_post_reactions;
create policy page_post_reactions_self_update on public.page_post_reactions
  for update to authenticated
  using (
    profile_id = (select auth.uid())
    and exists (
      select 1 from public.page_posts pp
      join public.pages p on p.id = pp.page_id
      where pp.id = page_post_reactions.post_id
        and pp.status in ('approved', 'published')
        and p.is_active
        and private.page_content_visible(pp.page_id, pp.visibility, pp.author_id)
    )
  )
  with check (
    profile_id = (select auth.uid())
    and exists (
      select 1 from public.page_posts pp
      join public.pages p on p.id = pp.page_id
      where pp.id = page_post_reactions.post_id
        and pp.status in ('approved', 'published')
        and p.is_active
        and private.page_content_visible(pp.page_id, pp.visibility, pp.author_id)
    )
  );

drop policy if exists page_post_reactions_self_delete on public.page_post_reactions;
create policy page_post_reactions_self_delete on public.page_post_reactions
  for delete to authenticated
  using (profile_id = (select auth.uid()));

drop policy if exists page_post_comments_visible_select on public.page_post_comments;
create policy page_post_comments_visible_select on public.page_post_comments
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.page_posts pp
      join public.pages p on p.id = pp.page_id
      where pp.id = page_post_comments.post_id
        and pp.page_id = page_post_comments.page_id
        and pp.status in ('approved', 'published')
        and p.is_active
        and private.page_content_visible(pp.page_id, pp.visibility, pp.author_id)
    )
  );

drop policy if exists page_post_comments_authenticated_insert on public.page_post_comments;
create policy page_post_comments_authenticated_insert on public.page_post_comments
  for insert to authenticated
  with check (
    profile_id = (select auth.uid())
    and exists (
      select 1 from public.page_posts pp
      join public.pages p on p.id = pp.page_id
      where pp.id = page_post_comments.post_id
        and pp.page_id = page_post_comments.page_id
        and pp.status in ('approved', 'published')
        and p.is_active
        and private.page_content_visible(pp.page_id, pp.visibility, pp.author_id)
    )
    and (
      parent_comment_id is null
      or exists (
        select 1 from public.page_post_comments parent
        where parent.id = page_post_comments.parent_comment_id
          and parent.post_id = page_post_comments.post_id
          and parent.parent_comment_id is null
      )
    )
  );

drop policy if exists page_post_comments_author_or_page_team_update on public.page_post_comments;
create policy page_post_comments_author_or_page_team_update on public.page_post_comments
  for update to authenticated
  using (
    (
      profile_id = (select auth.uid())
      or private.page_has_role(page_id, array['owner', 'admin', 'editor']::text[])
    )
    and exists (
      select 1 from public.page_posts pp
      join public.pages p on p.id = pp.page_id
      where pp.id = page_post_comments.post_id
        and pp.page_id = page_post_comments.page_id
        and pp.status in ('approved', 'published')
        and p.is_active
        and private.page_content_visible(pp.page_id, pp.visibility, pp.author_id)
    )
  )
  with check (
    (
      profile_id = (select auth.uid())
      or private.page_has_role(page_id, array['owner', 'admin', 'editor']::text[])
    )
    and exists (
      select 1 from public.page_posts pp
      join public.pages p on p.id = pp.page_id
      where pp.id = page_post_comments.post_id
        and pp.page_id = page_post_comments.page_id
        and pp.status in ('approved', 'published')
        and p.is_active
        and private.page_content_visible(pp.page_id, pp.visibility, pp.author_id)
    )
  );

drop policy if exists page_post_comments_author_or_page_team_delete on public.page_post_comments;
create policy page_post_comments_author_or_page_team_delete on public.page_post_comments
  for delete to authenticated
  using (
    (
      profile_id = (select auth.uid())
      or private.page_has_role(page_id, array['owner', 'admin', 'editor']::text[])
    )
    and exists (
      select 1 from public.page_posts pp
      join public.pages p on p.id = pp.page_id
      where pp.id = page_post_comments.post_id
        and pp.page_id = page_post_comments.page_id
        and pp.status in ('approved', 'published')
        and p.is_active
        and private.page_content_visible(pp.page_id, pp.visibility, pp.author_id)
    )
  );

drop policy if exists page_post_comment_reactions_visible_select on public.page_post_comment_reactions;
create policy page_post_comment_reactions_visible_select on public.page_post_comment_reactions
  for select to anon, authenticated
  using (exists (
    select 1 from public.page_post_comments c
    join public.page_posts pp on pp.id = c.post_id
    join public.pages p on p.id = c.page_id
    where c.id = page_post_comment_reactions.comment_id
      and pp.status in ('approved', 'published')
      and p.is_active
      and private.page_content_visible(pp.page_id, pp.visibility, pp.author_id)
  ));

drop policy if exists page_post_comment_reactions_self_insert on public.page_post_comment_reactions;
create policy page_post_comment_reactions_self_insert on public.page_post_comment_reactions
  for insert to authenticated
  with check (
    profile_id = (select auth.uid())
    and exists (
      select 1 from public.page_post_comments c
      join public.page_posts pp on pp.id = c.post_id
      join public.pages p on p.id = c.page_id
      where c.id = page_post_comment_reactions.comment_id
        and pp.status in ('approved', 'published')
        and p.is_active
        and private.page_content_visible(pp.page_id, pp.visibility, pp.author_id)
    )
  );

drop policy if exists page_post_comment_reactions_self_update on public.page_post_comment_reactions;
create policy page_post_comment_reactions_self_update on public.page_post_comment_reactions
  for update to authenticated
  using (
    profile_id = (select auth.uid())
    and exists (
      select 1 from public.page_post_comments c
      join public.page_posts pp on pp.id = c.post_id
      join public.pages p on p.id = c.page_id
      where c.id = page_post_comment_reactions.comment_id
        and pp.status in ('approved', 'published')
        and p.is_active
        and private.page_content_visible(pp.page_id, pp.visibility, pp.author_id)
    )
  )
  with check (
    profile_id = (select auth.uid())
    and exists (
      select 1 from public.page_post_comments c
      join public.page_posts pp on pp.id = c.post_id
      join public.pages p on p.id = c.page_id
      where c.id = page_post_comment_reactions.comment_id
        and pp.status in ('approved', 'published')
        and p.is_active
        and private.page_content_visible(pp.page_id, pp.visibility, pp.author_id)
    )
  );

drop policy if exists page_post_comment_reactions_self_delete on public.page_post_comment_reactions;
create policy page_post_comment_reactions_self_delete on public.page_post_comment_reactions
  for delete to authenticated
  using (profile_id = (select auth.uid()));

revoke all privileges on table
  public.page_post_reactions,
  public.page_post_comments,
  public.page_post_comment_reactions
from anon, authenticated;

grant select on public.page_post_reactions, public.page_post_comments, public.page_post_comment_reactions to anon, authenticated;
grant insert (post_id, profile_id, reaction) on public.page_post_reactions to authenticated;
grant update (post_id, profile_id, reaction) on public.page_post_reactions to authenticated;
grant delete on public.page_post_reactions to authenticated;
grant insert (post_id, page_id, profile_id, parent_comment_id, content) on public.page_post_comments to authenticated;
grant update (content, updated_at) on public.page_post_comments to authenticated;
grant delete on public.page_post_comments to authenticated;
grant insert (comment_id, profile_id, reaction) on public.page_post_comment_reactions to authenticated;
grant update (comment_id, profile_id, reaction) on public.page_post_comment_reactions to authenticated;
grant delete on public.page_post_comment_reactions to authenticated;

commit;
