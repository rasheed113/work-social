begin;

select plan(8);

select has_column(
  'public',
  'user_settings',
  'preferred_language',
  'Account language preference column exists'
);

select col_type_is(
  'public',
  'user_settings',
  'preferred_language',
  'text',
  'Language preference is stored as text'
);

select col_not_null(
  'public',
  'user_settings',
  'preferred_language',
  'Language preference cannot be null'
);

select col_default_is(
  'public',
  'user_settings',
  'preferred_language',
  '''en''::text',
  'Existing and new accounts default to English'
);

select ok(
  exists (
    select 1
    from pg_constraint
    where conrelid = 'public.user_settings'::regclass
      and conname = 'user_settings_preferred_language_check'
  ),
  'Language preference has an allowed-value constraint'
);

select ok(
  exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'user_settings'
      and policyname = 'settings_select_own'
      and cmd = 'SELECT'
      and qual like '%auth.uid()%'
  ),
  'Existing owner-only SELECT policy remains in place'
);

select ok(
  exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'user_settings'
      and policyname = 'settings_insert_own'
      and cmd = 'INSERT'
      and with_check like '%auth.uid()%'
  ),
  'Existing owner-only INSERT policy remains in place'
);

select ok(
  exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'user_settings'
      and policyname = 'settings_update_own'
      and cmd = 'UPDATE'
      and qual like '%auth.uid()%'
      and with_check like '%auth.uid()%'
  ),
  'Existing owner-only UPDATE policy remains in place'
);

select * from finish();
rollback;
