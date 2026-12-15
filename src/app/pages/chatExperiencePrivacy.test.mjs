import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [migration, chatPage] = await Promise.all([
  readFile(new URL('../../../supabase/migrations/20261215101500_whatsapp_status_and_call_history.sql', import.meta.url), 'utf8'),
  readFile(new URL('./ChatExperiencePage.tsx', import.meta.url), 'utf8'),
]);

const visibility = migration.match(/create or replace function private\.can_view_work_social_status[\s\S]*?\$status_visibility\$;/)?.[0] ?? '';
assert.ok(visibility, 'Status visibility helper must exist');
assert.match(visibility, /public\.is_blocked_between\(v_viewer, p_owner\)/, 'Blocks in either direction must deny Status access');
assert.match(visibility, /public\.friends/, 'Accepted friends must be allowed to view Status');
assert.match(visibility, /if coalesce\(v_private, false\) then[\s\S]*?return exists/, 'Private account owners must be friends-only');
assert.match(visibility, /public\.follows[\s\S]*?follower_id = v_viewer[\s\S]*?following_id = p_owner/, 'A viewer must follow the Status owner to qualify as a follower');
assert.match(migration, /on public\.work_social_statuses for select to authenticated[\s\S]*?private\.can_view_work_social_status\(profile_id\)/, 'Status rows must use the privacy helper');
assert.match(migration, /on storage\.objects for select to authenticated[\s\S]*?private\.can_view_work_social_status\(s\.profile_id\)/, 'Status media must use the same privacy helper');

assert.match(chatPage, /tab==='updates'&&<WorkSocialUpdatesPage profileId=\{profileId\}\/>/, 'Updates tab must render the Status page');
assert.doesNotMatch(chatPage, /NotificationsPage/, 'Notifications must not be rendered in the Updates tab');
assert.match(chatPage, /const select=\(next:Tab\)=>\{[\s\S]*?setTab\(next\);[\s\S]*?\};/, 'Chat tab selection must be local component state');
assert.doesNotMatch(chatPage, /window\.history\.pushState/, 'Chat tab selection must not change application routes');

console.log('Chat experience privacy and Updates routing tests passed.');
