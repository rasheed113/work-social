import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const account = read('./pages/ContractorAccountPage.tsx');

const explore = read('./pages/ContractorExplorePage.tsx');
assert.match(explore, /expandedTeamId/);
assert.match(explore, /expandedRouteKey/);
assert.match(explore, /open=\\{expandedTeamId === team\\.team_id\\}/);
assert.match(explore, /setExpandedTeamId\\(current => current === team\\.team_id \\? null : team\\.team_id\\)/);
assert.match(explore, /open=\\{expanded\\}/);
assert.match(explore, /setExpandedRouteKey\\(current => current === key \\? null : key\\)/);
assert.match(explore, /className="cx-route-open"/);
assert.match(explore, /setExpandedRouteKey\\(null\\)/);
assert.match(explore, /payment-distribution/);
assert.match(explore, /section=\x27members\x27/);

const overview = read('./pages/ContractorOverviewPage.tsx');
const teamDashboard = read('./pages/ContractorTeamDashboardPage.tsx');
const workerNavigation = read('../../features/worker/components/WorkerNavigation.tsx');
const teamPage = read('./pages/ContractorTeamPage.tsx');
const addMembers = read('./components/ContractorAddMembersWorkflow.tsx');
const createTeam = read('./components/ContractorCreateTeamWorkflow.tsx');
const teamFinance = read('./pages/ContractorTeamFinancePage.tsx');
const teamSettings = read('./pages/ContractorTeamSettingsPage.tsx');

assert.doesNotMatch(account, /document\.querySelectorAll<HTMLElement>\('\.co-team'\)/);

assert.match(overview, /onClick=\{event=>\{if\(\(event\.target as HTMLElement\)\.closest/);
assert.match(overview, /view=team-dashboard&team=\$\{team\.team_number\}/);
assert.match(overview, /onKeyDown=\{event=>\{if\(event\.target!==event\.currentTarget\)return/);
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
assert.match(account, /setTeamMemberPanel\(section==='members'\?'members'/);
assert.match(account, /onCloseMembers=\{\(\)=>changeTeamMemberPanel\(null\)\}/);

assert.doesNotMatch(account, /ContractorTrashPage|view==='trash'/, 'Contractor account must not expose a duplicate Trash page.');
assert.doesNotMatch(overview, /view=trash/, 'Contractor Overview must not link to a contractor-wide Trash screen.');
assert.match(teamDashboard, /contractor_work_entry_trash/, 'Team Dashboard must retain its team-scoped Trash data source.');
assert.match(teamDashboard, /restore_contractor_work_entry_from_trash/);
assert.match(teamDashboard, /permanently_delete_contractor_work_entry_from_trash/);
assert.ok(teamDashboard.includes("q=q.eq('team_id',team.id)"), 'Trash rows must be filtered to the selected team.');
assert.ok(teamDashboard.includes("countQuery=countQuery.eq('team_id',team.id)"), 'Trash count must be filtered to the selected team.');
assert.ok(teamDashboard.includes('useOverlayBack(Boolean(trashConfirmId)'), 'Trash confirmation must retain Android Back handling.');
assert.ok(teamDashboard.includes('useOverlayBack(trashOpen'), 'Team Trash overlay must retain Android Back handling.');
assert.doesNotMatch(teamDashboard, /initialTrashOpen/);
assert.match(teamDashboard, /teamNumber: string/);
assert.doesNotMatch(teamDashboard, /teamNumber\?:/);
assert.match(teamDashboard, /eq\('team_id',resolved\.id\)/);

console.log('Contractor Mode cleanup: duplicate account Trash removed; team-scoped Trash lifecycle and explicit Overview navigation contracts passed.');
