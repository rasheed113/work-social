import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const teamDashboard = read('./pages/ContractorTeamDashboardPage.tsx');
const accountTrash = read('./pages/ContractorTrashPage.tsx');
const teamTrash = read('./components/ContractorTeamTrash.tsx');
const teamWorkersDashboard = read('./pages/ContractorTeamPage.tsx');
const account = read('./pages/ContractorAccountPage.tsx');
const router = read('../../app/Router.tsx');
const migration = read('../../../supabase/migrations/20261215160000_contractor_trash_complete_lifecycle.sql');

assert.match(teamDashboard, /restore_contractor_work_entry_from_trash/);
assert.match(teamDashboard, /permanently_delete_contractor_work_entry_from_trash/);
assert.doesNotMatch(teamDashboard, /initialTrashOpen/);
assert.match(teamDashboard, /trashTotal/);
assert.match(teamDashboard, /Remove permanently/);
assert.match(teamDashboard, /role="alertdialog"/);
assert.match(teamDashboard, /Trash is empty/);
assert.match(teamDashboard, /Showing the latest/);

assert.match(accountTrash, /restore_contractor_work_entry_from_trash/);
assert.match(accountTrash, /permanently_delete_contractor_work_entry_from_trash/);
assert.match(accountTrash, /\.eq\('profile_id', profileId\)/);
assert.match(accountTrash, /role="alertdialog"/);
assert.match(accountTrash, /Trash is empty/);
assert.match(accountTrash, /Showing the latest/);
assert.match(account, /view==='trash'\)return <ContractorTrashPage profileId=\{profile.id\}\/?>/);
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

assert.match(teamWorkersDashboard, /ctd-history-name\{font-size:16px/);
assert.match(teamWorkersDashboard, /ctd-history-worker\{font-size:13px/);
assert.match(teamWorkersDashboard, /ctd-history-meta\{font-size:12px/);
assert.match(teamWorkersDashboard, /ctd-history-modal\{width:min\(680px,100%\)/);
assert.match(teamWorkersDashboard, /ctd-history-list\{flex:1 1 auto;min-height:0/);
assert.match(teamWorkersDashboard, /ctd-card-caption\{font-size:10px/);
assert.match(teamWorkersDashboard, /ctd-work-meta\{font-size:11px/);
assert.match(teamWorkersDashboard, /@media\(max-width:360px\)/);

console.log('Contractor teamWorkersDashboard/team Trash and readable Team Dashboard history regression checks passed.');
