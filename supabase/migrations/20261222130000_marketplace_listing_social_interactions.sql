-- Real Marketplace listing reactions, comments and per-user hide controls.
create table if not exists public.marketplace_listing_reactions (
  listing_id uuid not null references public.marketplace_listings(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  reaction text not null check (reaction in ('like','love','haha','wow','sad','angry')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (listing_id, profile_id)
);
create index if not exists marketplace_listing_reactions_listing_idx on public.marketplace_listing_reactions(listing_id);

create table if not exists public.marketplace_listing_comments (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.marketplace_listings(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists marketplace_listing_comments_listing_idx on public.marketplace_listing_comments(listing_id, created_at);

create table if not exists public.hidden_marketplace_listings (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.marketplace_listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (profile_id, listing_id)
);

alter table public.marketplace_listing_reactions enable row level security;
alter table public.marketplace_listing_comments enable row level security;
alter table public.hidden_marketplace_listings enable row level security;

drop policy if exists marketplace_listing_reactions_read on public.marketplace_listing_reactions;
create policy marketplace_listing_reactions_read on public.marketplace_listing_reactions for select to authenticated
using (exists (select 1 from public.marketplace_listings l where l.id = listing_id and (l.status in ('available','availability_unconfirmed') or l.profile_id = (select auth.uid()))));
drop policy if exists marketplace_listing_reactions_insert_own on public.marketplace_listing_reactions;
create policy marketplace_listing_reactions_insert_own on public.marketplace_listing_reactions for insert to authenticated
with check (profile_id = (select auth.uid()) and exists (select 1 from public.marketplace_listings l where l.id = listing_id and l.profile_id <> (select auth.uid()) and l.status in ('available','availability_unconfirmed')));
drop policy if exists marketplace_listing_reactions_update_own on public.marketplace_listing_reactions;
create policy marketplace_listing_reactions_update_own on public.marketplace_listing_reactions for update to authenticated
using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
drop policy if exists marketplace_listing_reactions_delete_own on public.marketplace_listing_reactions;
create policy marketplace_listing_reactions_delete_own on public.marketplace_listing_reactions for delete to authenticated
using (profile_id = (select auth.uid()));

drop policy if exists marketplace_listing_comments_read on public.marketplace_listing_comments;
create policy marketplace_listing_comments_read on public.marketplace_listing_comments for select to authenticated
using (exists (select 1 from public.marketplace_listings l where l.id = listing_id and (l.status in ('available','availability_unconfirmed') or l.profile_id = (select auth.uid()))));
drop policy if exists marketplace_listing_comments_insert_own on public.marketplace_listing_comments;
create policy marketplace_listing_comments_insert_own on public.marketplace_listing_comments for insert to authenticated
with check (profile_id = (select auth.uid()) and exists (select 1 from public.marketplace_listings l where l.id = listing_id and l.profile_id <> (select auth.uid()) and l.status in ('available','availability_unconfirmed')));
drop policy if exists marketplace_listing_comments_update_own on public.marketplace_listing_comments;
create policy marketplace_listing_comments_update_own on public.marketplace_listing_comments for update to authenticated
using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
drop policy if exists marketplace_listing_comments_delete_participant on public.marketplace_listing_comments;
create policy marketplace_listing_comments_delete_participant on public.marketplace_listing_comments for delete to authenticated
using (profile_id = (select auth.uid()) or exists (select 1 from public.marketplace_listings l where l.id = listing_id and l.profile_id = (select auth.uid())));

drop policy if exists hidden_marketplace_listings_read_own on public.hidden_marketplace_listings;
create policy hidden_marketplace_listings_read_own on public.hidden_marketplace_listings for select to authenticated
using (profile_id = (select auth.uid()));
drop policy if exists hidden_marketplace_listings_insert_own on public.hidden_marketplace_listings;
create policy hidden_marketplace_listings_insert_own on public.hidden_marketplace_listings for insert to authenticated
with check (profile_id = (select auth.uid()) and exists (select 1 from public.marketplace_listings l where l.id = listing_id and l.profile_id <> (select auth.uid())));
drop policy if exists hidden_marketplace_listings_delete_own on public.hidden_marketplace_listings;
create policy hidden_marketplace_listings_delete_own on public.hidden_marketplace_listings for delete to authenticated
using (profile_id = (select auth.uid()));

grant select, insert, update, delete on public.marketplace_listing_reactions to authenticated;
grant select, insert, update, delete on public.marketplace_listing_comments to authenticated;
grant select, insert, delete on public.hidden_marketplace_listings to authenticated;
