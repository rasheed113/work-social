-- Work Social Marketplace: listings, responses, media, lifecycle and 15-day availability reminders.
create table if not exists public.marketplace_listings (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('job','sale','wanted','rental','service','business_opportunity')),
  category text not null check (category in ('jobs','machinery','factory_space','products_materials','services','business_opportunities')),
  title text not null check (char_length(btrim(title)) between 4 and 140),
  description text not null check (char_length(btrim(description)) between 10 and 5000),
  location text check (location is null or char_length(location) <= 200),
  price_amount numeric(14,2) check (price_amount is null or price_amount >= 0),
  price_period text check (price_period is null or price_period in ('one_time','hour','day','week','month')),
  currency text not null default 'PKR' check (currency in ('PKR','USD','AED','SAR','GBP','EUR')),
  condition text check (condition is null or char_length(condition) <= 80),
  contact_phone text check (contact_phone is null or char_length(contact_phone) <= 40),
  status text not null default 'available' check (status in ('available','sold','rented_out','filled','completed','closed','availability_unconfirmed')),
  sale_source text check (sale_source is null or sale_source in ('work_social','local_offline','other_platform')),
  sold_at timestamptz,
  availability_confirmed_at timestamptz not null default now(),
  availability_prompted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search_text text generated always as (lower(title || ' ' || description || ' ' || coalesce(location,''))) stored,
  constraint marketplace_sold_source_required check (status <> 'sold' or sale_source is not null)
);

create index if not exists marketplace_listings_feed_idx on public.marketplace_listings(status, created_at desc);
create index if not exists marketplace_listings_owner_idx on public.marketplace_listings(profile_id, created_at desc);
create index if not exists marketplace_listings_category_idx on public.marketplace_listings(category, status, created_at desc);
create index if not exists marketplace_listings_search_idx on public.marketplace_listings using gin (to_tsvector('simple', search_text));

create table if not exists public.marketplace_listing_media (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.marketplace_listings(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists marketplace_listing_media_listing_idx on public.marketplace_listing_media(listing_id, created_at);

create table if not exists public.marketplace_responses (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.marketplace_listings(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  response_type text not null check (response_type in ('application','inquiry')),
  message text not null check (char_length(btrim(message)) between 2 and 2000),
  status text not null default 'pending' check (status in ('pending','viewed','accepted','rejected','withdrawn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (listing_id, profile_id, response_type)
);
create index if not exists marketplace_responses_owner_listing_idx on public.marketplace_responses(listing_id, created_at desc);
create index if not exists marketplace_responses_applicant_idx on public.marketplace_responses(profile_id, created_at desc);

alter table public.marketplace_listings enable row level security;
alter table public.marketplace_listing_media enable row level security;
alter table public.marketplace_responses enable row level security;

drop policy if exists marketplace_listings_read on public.marketplace_listings;
create policy marketplace_listings_read on public.marketplace_listings for select to authenticated
using (status in ('available','availability_unconfirmed') or profile_id = (select auth.uid()));
drop policy if exists marketplace_listings_insert_own on public.marketplace_listings;
create policy marketplace_listings_insert_own on public.marketplace_listings for insert to authenticated
with check (profile_id = (select auth.uid()));
drop policy if exists marketplace_listings_update_own on public.marketplace_listings;
create policy marketplace_listings_update_own on public.marketplace_listings for update to authenticated
using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
drop policy if exists marketplace_listings_delete_own on public.marketplace_listings;
create policy marketplace_listings_delete_own on public.marketplace_listings for delete to authenticated
using (profile_id = (select auth.uid()));

drop policy if exists marketplace_media_read on public.marketplace_listing_media;
create policy marketplace_media_read on public.marketplace_listing_media for select to authenticated
using (exists (select 1 from public.marketplace_listings l where l.id = listing_id and (l.status in ('available','availability_unconfirmed') or l.profile_id = (select auth.uid()))));
drop policy if exists marketplace_media_insert_own on public.marketplace_listing_media;
create policy marketplace_media_insert_own on public.marketplace_listing_media for insert to authenticated
with check (profile_id = (select auth.uid()) and exists (select 1 from public.marketplace_listings l where l.id = listing_id and l.profile_id = (select auth.uid())));
drop policy if exists marketplace_media_delete_own on public.marketplace_listing_media;
create policy marketplace_media_delete_own on public.marketplace_listing_media for delete to authenticated
using (profile_id = (select auth.uid()));

drop policy if exists marketplace_responses_read_participant on public.marketplace_responses;
create policy marketplace_responses_read_participant on public.marketplace_responses for select to authenticated
using (profile_id = (select auth.uid()) or exists (select 1 from public.marketplace_listings l where l.id = listing_id and l.profile_id = (select auth.uid())));
drop policy if exists marketplace_responses_insert_applicant on public.marketplace_responses;
create policy marketplace_responses_insert_applicant on public.marketplace_responses for insert to authenticated
with check (profile_id = (select auth.uid()) and exists (select 1 from public.marketplace_listings l where l.id = listing_id and l.profile_id <> (select auth.uid()) and l.status = 'available'));
drop policy if exists marketplace_responses_update_owner_or_applicant on public.marketplace_responses;
create policy marketplace_responses_update_owner_or_applicant on public.marketplace_responses for update to authenticated
using (profile_id = (select auth.uid()) or exists (select 1 from public.marketplace_listings l where l.id = listing_id and l.profile_id = (select auth.uid())))
with check (profile_id = (select auth.uid()) or exists (select 1 from public.marketplace_listings l where l.id = listing_id and l.profile_id = (select auth.uid())));

grant select, insert, update, delete on public.marketplace_listings to authenticated;
grant select, insert, delete on public.marketplace_listing_media to authenticated;
grant select, insert, update on public.marketplace_responses to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('marketplace-media','marketplace-media',true,10485760,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 10485760, allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists marketplace_media_storage_read on storage.objects;
create policy marketplace_media_storage_read on storage.objects for select to authenticated
using (bucket_id = 'marketplace-media');
drop policy if exists marketplace_media_storage_insert_own on storage.objects;
create policy marketplace_media_storage_insert_own on storage.objects for insert to authenticated
with check (bucket_id = 'marketplace-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists marketplace_media_storage_delete_own on storage.objects;
create policy marketplace_media_storage_delete_own on storage.objects for delete to authenticated
using (bucket_id = 'marketplace-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Keep existing notification types intact while adding the Marketplace reminder type.
alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications add constraint notifications_type_check
check (type = any (array['like','comment','comment_reply','mention_post','mention_comment','follow','message','friend_request','friend_accept','attendance_reminder','team_invitation','contractor_work_entry_report','marketplace_availability_check']::text[]));

create or replace function public.marketplace_process_availability_reminders()
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.marketplace_listings
  set status = 'availability_unconfirmed', updated_at = now()
  where status = 'available'
    and availability_confirmed_at <= now() - interval '30 days';

  insert into public.notifications(receiver_id, sender_id, type, is_read, metadata)
  select l.profile_id, l.profile_id, 'marketplace_availability_check', false,
    jsonb_build_object('listing_id', l.id, 'listing_title', l.title, 'prompt', 'Is this item still available?')
  from public.marketplace_listings l
  where l.status = 'available'
    and l.availability_confirmed_at <= now() - interval '15 days'
    and l.availability_prompted_at is null;

  update public.marketplace_listings
  set availability_prompted_at = now(), updated_at = now()
  where status = 'available'
    and availability_confirmed_at <= now() - interval '15 days'
    and availability_prompted_at is null;
end;
$$;
revoke all on function public.marketplace_process_availability_reminders() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('marketplace-availability-reminders', '0 8 * * *',
      'select public.marketplace_process_availability_reminders()');
  end if;
end;
$$;
