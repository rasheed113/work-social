-- Consolidate auth signup profile creation and close anonymous EXECUTE access
-- for the six SECURITY DEFINER functions identified by the Supabase security audit.
--
-- The two historical signup triggers both inserted profiles and user_settings.
-- Keep one trigger and merge both metadata conventions:
--   username: user_name metadata -> email local part -> stable user_<id> fallback
--   display name: display_name metadata -> full_name metadata -> email local part
--
-- Keep handle_new_user() as a legacy trigger function for compatibility, but
-- detach its duplicate auth.users trigger. The single active signup trigger
-- calls handle_new_user_profile(), whose implementation below includes both
-- legacy and newer signup metadata handling.

drop trigger if exists on_auth_user_created on auth.users;

create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  email_local_part text;
  base_username text;
  final_username text;
  base_display_name text;
begin
  email_local_part := split_part(coalesce(new.email, ''), '@', 1);

  -- Preserve the older display_name metadata while also supporting full_name.
  base_display_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(email_local_part), ''),
    'New User'
  );

  -- Preserve the newer user_name sanitization/uniqueness behavior and the
  -- older email-local-part fallback, including a stable fallback for no email.
  base_username := lower(regexp_replace(
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'user_name'), ''),
      nullif(trim(email_local_part), ''),
      'user_' || substr(new.id::text, 1, 8)
    ),
    '[^a-zA-Z0-9_]+',
    '_',
    'g'
  ));
  base_username := left(nullif(trim(base_username, '_'), ''), 24);

  if base_username is null then
    base_username := 'user_' || substr(new.id::text, 1, 8);
  end if;

  final_username := base_username;

  if exists (
    select 1
    from public.profiles
    where username = final_username
  ) then
    final_username := left(base_username, 16) || '_' ||
      substr(replace(new.id::text, '-', ''), 1, 8);
  end if;

  insert into public.profiles (id, username, display_name)
  values (new.id, final_username, base_display_name)
  on conflict (id) do nothing;

  insert into public.user_settings (profile_id)
  values (new.id)
  on conflict (profile_id) do nothing;

  return new;
end;
$$;

-- Recreate the remaining signup trigger explicitly so only one profile
-- creation trigger remains attached to auth.users.
drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row
execute function public.handle_new_user_profile();

-- Restrict the three SECURITY DEFINER RPCs: no PUBLIC/anon execution;
-- authenticated users retain the existing application-facing access.
revoke all on function public.add_worker_team_finance_received(bigint, numeric, timestamp with time zone, text)
  from public, anon;
grant execute on function public.add_worker_team_finance_received(bigint, numeric, timestamp with time zone, text)
  to authenticated;

revoke all on function public.create_direct_conversation(uuid)
  from public, anon;
grant execute on function public.create_direct_conversation(uuid)
  to authenticated;

revoke all on function public.get_worker_team_finance_earnings_history(bigint, text)
  from public, anon;
grant execute on function public.get_worker_team_finance_earnings_history(bigint, text)
  to authenticated;

-- Trigger functions are not callable as ordinary RPCs, but their EXECUTE
-- grants are still narrowed to authenticated as requested. PostgreSQL trigger
-- execution continues through the trigger binding.
revoke all on function public.handle_new_user()
  from public, anon;
grant execute on function public.handle_new_user()
  to authenticated;

revoke all on function public.handle_new_user_profile()
  from public, anon;
grant execute on function public.handle_new_user_profile()
  to authenticated;

revoke all on function public.touch_conversation_on_message()
  from public, anon;
grant execute on function public.touch_conversation_on_message()
  to authenticated;
