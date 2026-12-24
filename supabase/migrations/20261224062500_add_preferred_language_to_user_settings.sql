-- Account-wide UI language preference. Existing users default to English.
-- Existing user_settings RLS policies and authenticated grants already scope
-- SELECT/INSERT/UPDATE to the owning profile; this migration does not widen access.

alter table public.user_settings
  add column if not exists preferred_language text not null default 'en';

do $migration$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.user_settings'::regclass
      and conname = 'user_settings_preferred_language_check'
  ) then
    alter table public.user_settings
      add constraint user_settings_preferred_language_check
      check (preferred_language in ('en', 'ur'));
  end if;
end;
$migration$;

comment on column public.user_settings.preferred_language is
  'Account-wide Work Social interface language: en (English) or ur (Urdu).';
