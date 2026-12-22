-- Home-style two-level Marketplace comment threads and mention notifications.
alter table public.marketplace_listing_comments
  add column if not exists parent_comment_id uuid;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'marketplace_listing_comments_parent_comment_id_fkey'
      and conrelid = 'public.marketplace_listing_comments'::regclass
  ) then
    alter table public.marketplace_listing_comments
      add constraint marketplace_listing_comments_parent_comment_id_fkey
      foreign key (parent_comment_id)
      references public.marketplace_listing_comments(id)
      on delete cascade;
  end if;
end $$;

create index if not exists marketplace_listing_comments_parent_idx
  on public.marketplace_listing_comments(parent_comment_id, created_at)
  where parent_comment_id is not null;

create or replace function public.validate_marketplace_listing_comment_parent()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $function$
declare parent_listing_id uuid; parent_parent_id uuid;
begin
  if new.parent_comment_id is null then return new; end if;
  select listing_id, parent_comment_id
    into parent_listing_id, parent_parent_id
  from public.marketplace_listing_comments
  where id = new.parent_comment_id;
  if parent_listing_id is null or parent_listing_id <> new.listing_id then
    raise exception 'Reply must belong to the same Marketplace listing.';
  end if;
  if parent_parent_id is not null then
    raise exception 'Marketplace comments support replies to top-level comments only.';
  end if;
  return new;
end;
$function$;

drop trigger if exists trg_validate_marketplace_listing_comment_parent on public.marketplace_listing_comments;
create trigger trg_validate_marketplace_listing_comment_parent
before insert or update of parent_comment_id, listing_id
on public.marketplace_listing_comments
for each row execute function public.validate_marketplace_listing_comment_parent();

drop policy if exists marketplace_listing_comments_insert_own on public.marketplace_listing_comments;
create policy marketplace_listing_comments_insert_own
on public.marketplace_listing_comments for insert to authenticated
with check (
  profile_id = (select auth.uid())
  and exists (
    select 1 from public.marketplace_listings l
    where l.id = listing_id
      and (l.profile_id = (select auth.uid()) or l.status in ('available','availability_unconfirmed'))
  )
  and (
    parent_comment_id is null
    or exists (
      select 1 from public.marketplace_listing_comments parent
      where parent.id = parent_comment_id
        and parent.listing_id = listing_id
        and parent.parent_comment_id is null
    )
  )
);

create or replace function public.notify_marketplace_listing_comment()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  owner_id uuid;
  parent_author uuid;
  mentioned record;
begin
  select profile_id into owner_id
  from public.marketplace_listings where id = new.listing_id;

  if new.parent_comment_id is not null then
    select profile_id into parent_author
    from public.marketplace_listing_comments where id = new.parent_comment_id;
    if parent_author is not null and parent_author <> new.profile_id then
      perform public.create_notification(
        parent_author, new.profile_id, 'comment_reply',
        null, null,
        jsonb_build_object('entity_type', 'marketplace_listing', 'listing_id', new.listing_id, 'marketplace_comment_id', new.id, 'parent_comment_id', new.parent_comment_id)
      );
    end if;
  elsif owner_id is not null and owner_id <> new.profile_id then
    perform public.create_notification(
      owner_id, new.profile_id, 'comment',
      null, null,
      jsonb_build_object('entity_type', 'marketplace_listing', 'listing_id', new.listing_id, 'marketplace_comment_id', new.id)
    );
  end if;

  for mentioned in
    select distinct p.id
    from regexp_matches(coalesce(new.content, ''), '@([A-Za-z0-9_]+)', 'g') as m
    join public.profiles p on lower(p.username) = lower(m[1])
    where p.id <> new.profile_id
  loop
    perform public.create_notification(
      mentioned.id, new.profile_id, 'mention_comment',
      null, null,
      jsonb_build_object(
        'username', (select username from public.profiles where id = mentioned.id),
        'entity_type', 'marketplace_listing',
        'listing_id', new.listing_id,
        'marketplace_comment_id', new.id
      )
    );
  end loop;
  return new;
end;
$function$;

drop trigger if exists trg_notify_marketplace_listing_comment on public.marketplace_listing_comments;
create trigger trg_notify_marketplace_listing_comment
after insert on public.marketplace_listing_comments
for each row execute function public.notify_marketplace_listing_comment();
