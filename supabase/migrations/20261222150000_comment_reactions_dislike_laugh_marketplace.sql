-- Align Home comment/reply reactions with the six-reaction product set
-- and add isolated reaction storage for Marketplace comments and replies.
update public.comment_reactions
set reaction = case reaction when 'haha' then 'laugh' when 'wow' then 'like' else reaction end
where reaction in ('haha', 'wow');

alter table public.comment_reactions
  drop constraint if exists comment_reactions_reaction_check;
alter table public.comment_reactions
  add constraint comment_reactions_reaction_check
  check (reaction in ('like', 'dislike', 'angry', 'love', 'sad', 'laugh'));

create table if not exists public.marketplace_listing_comment_reactions (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.marketplace_listing_comments(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  reaction text not null check (reaction in ('like', 'dislike', 'angry', 'love', 'sad', 'laugh')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint marketplace_listing_comment_reactions_comment_profile_key unique (comment_id, profile_id)
);

create index if not exists marketplace_listing_comment_reactions_comment_idx
  on public.marketplace_listing_comment_reactions(comment_id);

alter table public.marketplace_listing_comment_reactions enable row level security;

grant select, insert, update, delete on public.marketplace_listing_comment_reactions to authenticated;

drop policy if exists marketplace_listing_comment_reactions_select on public.marketplace_listing_comment_reactions;
create policy marketplace_listing_comment_reactions_select
on public.marketplace_listing_comment_reactions
for select to authenticated
using (
  exists (
    select 1
    from public.marketplace_listing_comments c
    join public.marketplace_listings l on l.id = c.listing_id
    where c.id = comment_id
      and (l.status in ('available', 'availability_unconfirmed') or l.profile_id = (select auth.uid()))
  )
);

drop policy if exists marketplace_listing_comment_reactions_insert_own on public.marketplace_listing_comment_reactions;
create policy marketplace_listing_comment_reactions_insert_own
on public.marketplace_listing_comment_reactions
for insert to authenticated
with check (
  profile_id = (select auth.uid())
  and exists (
    select 1
    from public.marketplace_listing_comments c
    join public.marketplace_listings l on l.id = c.listing_id
    where c.id = comment_id
      and (l.status in ('available', 'availability_unconfirmed') or l.profile_id = (select auth.uid()))
  )
);

drop policy if exists marketplace_listing_comment_reactions_update_own on public.marketplace_listing_comment_reactions;
create policy marketplace_listing_comment_reactions_update_own
on public.marketplace_listing_comment_reactions
for update to authenticated
using (profile_id = (select auth.uid()))
with check (
  profile_id = (select auth.uid())
  and exists (
    select 1
    from public.marketplace_listing_comments c
    join public.marketplace_listings l on l.id = c.listing_id
    where c.id = comment_id
      and (l.status in ('available', 'availability_unconfirmed') or l.profile_id = (select auth.uid()))
  )
);

drop policy if exists marketplace_listing_comment_reactions_delete_own on public.marketplace_listing_comment_reactions;
create policy marketplace_listing_comment_reactions_delete_own
on public.marketplace_listing_comment_reactions
for delete to authenticated
using (profile_id = (select auth.uid()));
