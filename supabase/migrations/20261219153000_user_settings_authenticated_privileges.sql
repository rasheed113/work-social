-- Least-privilege Data API access for signed-in privacy settings.
-- Existing RLS policies settings_select_own, settings_insert_own and
-- settings_update_own restrict every operation to profile_id = auth.uid().
-- Remove stale/nonessential table privileges before granting only what upsert needs.
revoke all privileges on table public.user_settings from anon, authenticated;
grant select, insert, update on table public.user_settings to authenticated;
