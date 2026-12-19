-- Allow signed-in users to read and save only their own privacy settings.
-- RLS is already enabled and the existing settings_select_own,
-- settings_insert_own and settings_update_own policies enforce profile ownership.
grant select, insert, update on table public.user_settings to authenticated;

-- Do not expose user_settings to anonymous visitors.
revoke all on table public.user_settings from anon;
