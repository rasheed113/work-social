import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const personal = read('./components/ContractorPersonalDashboard.tsx');
const teamTrash = read('./components/ContractorTeamTrash.tsx');
const account = read('./pages/ContractorAccountPage.tsx');
const router = read('../../app/Router.tsx');
const migration = read('../../../supabase/migrations/20261215160000_contractor_trash_complete_lifecycle.sql');

assert.match(personal, /restore_contractor_work_entry_from_trash/);
assert.match(personal, /permanently_delete_contractor_work_entry_from_trash/);
assert.match(personal, /initialTrashOpen/);
assert.match(personal, /if\(initialTrashOpen\)navigate\('\/work\/contractor\?view=dashboard'\)/);
assert.match(personal, /trashTotal/);
assert.match(personal, /Remove permanently/);
assert.match(personal, /role="alertdialog"/);
assert.match(personal, /Trash is empty/);
assert.match(personal, /Showing the latest/);
assert.match(account, /view==='trash'/);
assert.match(account, /initialView\?\?query\.get\('view'\)/);
assert.match(router, /pathname==='\/work\/trash' && accountMode==='contractor'/);
assert.match(router, /<ContractorAccountPage initialView="trash"\/>/);

assert.match(teamTrash, /get_worker_team_work_trash/);
assert.match(teamTrash, /restore_worker_team_work_entry/);
assert.match(teamTrash, /delete_worker_team_work_entry_permanently/);
assert.match(teamTrash, /confirmError/);
assert.match(teamTrash, /ctd-panel\.ctt-panel/);
assert.doesNotMatch(teamTrash, /immutable audit history is retained/i);

assert.match(migration, /old\.team_id/);
assert.match(migration, /team_id = excluded\.team_id/);
assert.match(migration, /security invoker/i);
assert.match(migration, /auth\.uid\(\)/);
assert.match(migration, /restore_contractor_work_entry_from_trash/);
assert.match(migration, /permanently_delete_contractor_work_entry_from_trash/);
assert.match(migration, /contractor_teams t[\s\S]*leader_profile_id = v_uid/);
assert.match(migration, /revoke all on function public\.restore_contractor_work_entry_from_trash\(uuid\) from public, anon/i);
assert.match(migration, /grant execute on function public\.restore_contractor_work_entry_from_trash\(uuid\) to authenticated/i);

console.log('Contractor personal and team Trash lifecycle regression checks passed.');
