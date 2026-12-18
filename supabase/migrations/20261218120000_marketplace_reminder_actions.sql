-- Marketplace reminder actions: include listing type for contextual notification buttons.
-- Also send the 15-day reminder before moving stale listings to availability_unconfirmed.
create or replace function public.marketplace_process_availability_reminders()
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.notifications(receiver_id, sender_id, type, is_read, metadata)
  select l.profile_id, l.profile_id, 'marketplace_availability_check', false,
    jsonb_build_object(
      'listing_id', l.id,
      'listing_title', l.title,
      'listing_kind', l.kind,
      'prompt', 'Is this listing still available?'
    )
  from public.marketplace_listings l
  where l.status = 'available'
    and l.availability_confirmed_at <= now() - interval '15 days'
    and l.availability_prompted_at is null;

  update public.marketplace_listings
  set availability_prompted_at = now(), updated_at = now()
  where status = 'available'
    and availability_confirmed_at <= now() - interval '15 days'
    and availability_prompted_at is null;

  update public.marketplace_listings
  set status = 'availability_unconfirmed', updated_at = now()
  where status = 'available'
    and availability_confirmed_at <= now() - interval '30 days';
end;
$$;

revoke all on function public.marketplace_process_availability_reminders() from public, anon, authenticated;
