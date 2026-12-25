import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const personal = read('./components/ContractorPersonalDashboard.tsx');
const accountTrash = read('./pages/ContractorTrashPage.tsx');
const teamTrash = read('./components/ContractorTeamTrash.tsx');
const teamDashboard = read('./pages/ContractorTeamPage.tsx');
const account = read('./pages/ContractorAccountPage.tsx');
const router = read('../../app/Router.tsx');
const migration = read('../../../supabase/migrations/20261215160000_contractor_trash_complete_lifecycle.sql');

assert.match(personal, /restore_contractor_work_entry_from_trash/);
assert.match(personal, /permanently_delete_contractor_work_entry_from_trash/);\nassert.doesNotMatch(personal, /initialTrashOpen/);\nassert.match(accountTrash, /restore_contractor_work_entry_from_trash/);\nassert.match(accountTrash, /permanently_delete_contractor_work_entry_from_trash/);\nassert.match(accountTrash, /\\.eq\\('profile_id', profileId\\)/);\nassert.match(accountTrash, /role=\\"alertdialog\\"/);\nassert.match(accountTrash, /Trash is empty/);
assert.match(personal, /if\(initialTrashOpen\)navigate\('\/work\/contractor\?view=dashboard'\)/);
assert.match(personal, /trashTotal/);
assert.match(personal, /Remove permanently/);
assert.match(personal, /role="alertdialog"/);
assert.match(personal, /Trash is empty/);
assert.match(personal, /Showing the latest/);
assert.match(account, /view==='trash'\\)return <ContractorTrashPage profileId=\\{profile.id\\}\\/>/);
assert.match(account, /initialView\?\?query\.get\('view'\)/);
assert.match(router, /pathname==='\/work\/trash' && accountMode==='contractor'/);
assert.match(router, /<ContractorAccountPage initialView="trash"\/>/);

assert.match(teamTrash, /get_worker_team_work_trash/);
assert.match(teamTrash, /restore_contractor_team_work_entry/);
assert.match(teamTrash, /permanently_remove_contractor_team_work_entry/);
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

assert.match(teamDashboard, /ctd-history-name\{font-size:16px/);
assert.match(teamDashboard, /ctd-history-worker\{font-size:13px/);
assert.match(teamDashboard, /ctd-history-meta\{font-size:12px/);
assert.match(teamDashboard, /ctd-history-modal\{width:min\(680px,100%\)/);
assert.match(teamDashboard, /ctd-history-list\{flex:1 1 auto;min-height:0/);
assert.match(teamDashboard, /ctd-card-caption\{font-size:10px/);
assert.match(teamDashboard, /ctd-work-meta\{font-size:11px/);
assert.match(teamDashboard, /@media\(max-width:360px\)/);

console.log('Contractor personal/team Trash and readable Team Dashboard history regression checks passed.');
