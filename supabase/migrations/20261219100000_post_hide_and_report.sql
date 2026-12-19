-- Per-viewer post hiding and private post reports.
-- This migration is intentionally not applied by this PR's implementation workflow.

create table if not exists public.hidden_posts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint hidden_posts_profile_post_key unique (profile_id, post_id)
);

create index if not exists hidden_posts_profile_created_idx
  on public.hidden_posts (profile_id, created_at desc);

alter table public.hidden_posts enable row level security;

drop policy if exists "Users can read their hidden posts" on public.hidden_posts;
create policy "Users can read their hidden posts"
  on public.hidden_posts for select to authenticated
  using ((select auth.uid()) = profile_id);

drop policy if exists "Users can hide other users posts" on public.hidden_posts;
create policy "Users can hide other users posts"
  on public.hidden_posts for insert to authenticated
  with check (
    (select auth.uid()) = profile_id
    and exists (
      select 1 from public.posts p
      where p.id = post_id and p.profile_id <> (select auth.uid())
    )
  );

drop policy if exists "Users can unhide their posts" on public.hidden_posts;
create policy "Users can unhide their posts"
  on public.hidden_posts for delete to authenticated
  using ((select auth.uid()) = profile_id);

grant select, insert, delete on public.hidden_posts to authenticated;
revoke all on public.hidden_posts from anon;

create table if not exists public.post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (reason in (
    'spam', 'harassment', 'hate', 'violence', 'nudity', 'false_information', 'other'
  )),
  details text check (details is null or char_length(details) <= 1000),
  status text not null default 'pending' check (status in ('pending', 'reviewing', 'actioned', 'dismissed')),
  created_at timestamptz not null default now(),
  constraint post_reports_post_reporter_key unique (post_id, reporter_id)
);

create index if not exists post_reports_status_created_idx
  on public.post_reports (status, created_at desc);

alter table public.post_reports enable row level security;

drop policy if exists "Users can submit reports for other users posts" on public.post_reports;
create policy "Users can submit reports for other users posts"
  on public.post_reports for insert to authenticated
  with check (
    (select auth.uid()) = reporter_id
    and exists (
      select 1 from public.posts p
      where p.id = post_id and p.profile_id <> (select auth.uid())
    )
  );

drop policy if exists "Users can read their own post reports" on public.post_reports;
create policy "Users can read their own post reports"
  on public.post_reports for select to authenticated
  using ((select auth.uid()) = reporter_id);

grant insert, select on public.post_reports to authenticated;
revoke all on public.post_reports from anon;
