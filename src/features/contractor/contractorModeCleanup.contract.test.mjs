import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const account = read('./pages/ContractorAccountPage.tsx');
const overview = read('./pages/ContractorOverviewPage.tsx');
const teamDashboard = read('./pages/ContractorTeamDashboardPage.tsx');
const trash = read('./pages/ContractorTrashPage.tsx');
const workerNavigation = read('../../features/worker/components/WorkerNavigation.tsx');
const teamPage = read('./pages/ContractorTeamPage.tsx');
const addMembers = read('./components/ContractorAddMembersWorkflow.tsx');
const createTeam = read('./components/ContractorCreateTeamWorkflow.tsx');
const teamFinance = read('./pages/ContractorTeamFinancePage.tsx');
const teamSettings = read('./pages/ContractorTeamSettingsPage.tsx');

assert.match(account, /import \{ ContractorTrashPage \} from '\.\/ContractorTrashPage'/);
assert.match(account, /view==='trash'\)return <ContractorTrashPage profileId=\{profile\.id\}\/>/);
assert.doesNotMatch(account, /document\.querySelectorAll<HTMLElement>\('\.co-team'\)/);

assert.match(overview, /onClick=\{event=>\{if\(\(event\.target as HTMLElement\)\.closest/);
assert.match(overview, /view=team-dashboard&team=\$\{team\.team_number\}/);
assert.match(overview, /onKeyDown=\{event=>\{if\(event\.target!==event\.currentTarget\)return/);
assert.match(overview, /view=trash/);
assert.doesNotMatch(overview, /Personal Dashboard/);
assert.match(workerNavigation, /label: 'Overview'[\s\S]*?label: 'Settings'/);
assert.doesNotMatch(workerNavigation, /view=dashboard.*label: 'Dashboard'/);
assert.doesNotMatch(workerNavigation, /view=finance.*label: 'Finance'/);
assert.match(workerNavigation, /view=team-dashboard&team=\$\{contractorPersonalTeam\}/);
assert.match(workerNavigation, /currentView===targetView/);
assert.match(workerNavigation, /overviewAlias=targetView==='overview'/);
assert.match(workerNavigation, /settingsAlias=targetView==='settings'/);
assert.doesNotMatch(workerNavigation, /teamDashboardAlias/);
assert.match(teamFinance, /view=team-dashboard&team=\$\{encodeURIComponent/);
assert.match(teamSettings, /view=team-work&team=\$\{team\.team_number\}/);
assert.match(teamSettings, /view=overview/);
assert.match(teamPage, /onOpenAddMembers\?\.\(\)/);
assert.match(teamPage, /onOpenMembers\?\.\(\)/);
assert.doesNotMatch(teamPage, /No fake member records/);
assert.doesNotMatch(addMembers, /MutationObserver|querySelectorAll<HTMLButtonElement>/);
assert.doesNotMatch(createTeam, /MutationObserver|querySelector|work-social:create-team/);
assert.match(createTeam, /className=\"co5-create-team\"/);
assert.match(createTeam, /onCreated\?\.\(\)/);
assert.match(overview, /initialOpen=\{initialCreateTeamOpen\} onCreated=\{\(\)=>void load\(\)\}/);
assert.match(addMembers, /initialMembersOpen/);
assert.match(addMembers, /invite_worker_to_contractor_team/);
assert.match(addMembers, /remove_contractor_team_member/);
assert.match(account, /section==='members'\?'members'/);
assert.match(account, /onCloseMembers=\{\(\)=>changeTeamMemberPanel\(null\)\}/);

assert.doesNotMatch(teamDashboard, /initialTrashOpen/);
assert.match(teamDashboard, /teamNumber: string/);
assert.doesNotMatch(teamDashboard, /teamNumber\?:/);
assert.match(teamDashboard, /eq\('team_id',resolved\.id\)/);
assert.match(trash, /\.eq\('profile_id', profileId\)/);
assert.match(trash, /restore_contractor_work_entry_from_trash/);
assert.match(trash, /permanently_delete_contractor_work_entry_from_trash/);
assert.match(trash, /role="alertdialog"/);

console.log('Contractor Mode P2 Trash extraction and explicit Overview navigation contracts passed.');
