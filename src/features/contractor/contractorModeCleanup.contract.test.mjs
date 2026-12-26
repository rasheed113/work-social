import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const account = read('./pages/ContractorAccountPage.tsx');

const explore = read('./pages/ContractorExplorePage.tsx');
assert.match(explore, /expandedTeamId/);
assert.match(explore, /open=\{expandedTeamId === team\.team_id\}/);
assert.match(explore, /setExpandedTeamId\(getNextExpandedTeamId\(expandedTeamId, teamId\)\)/, 'The Explore accordion must use the tested one-team-at-a-time state transition.');
const accordionHelper = read('./contractorTeamAccordion.ts');
assert.match(accordionHelper, /return currentTeamId === selectedTeamId \? null : selectedTeamId/);

assert.match(explore, /import \{ ContractorTeamDashboardPage \} from '\.\/ContractorTeamDashboardPage'/);
assert.match(explore, /expandedScreenKey/);
assert.ok(explore.includes("type TeamScreen = 'dashboard' | 'finance';"));
assert.ok(explore.includes("type TeamSide = 'company' | 'worker';"));
assert.match(explore, /expandedSideKey/);
assert.ok(explore.includes("<TeamPaymentDistributionPanel teamId={teamId} teamName={teamName} hideWorkerPaymentAction"));
assert.ok(explore.includes("<ContractorTeamFinancePage teamNumber={String(teamId)} inlineMode hideDistributionNavigation"));
assert.ok(explore.includes("screen={screen.key} side={side.key}"));
assert.doesNotMatch(explore, /key: 'workers'|key: 'distribution'|key: 'members'/);
const paymentDistribution = read('./pages/TeamPaymentDistributionPanel.tsx');
assert.match(paymentDistribution, /hideWorkerPaymentAction=false/);
assert.ok(paymentDistribution.includes('!hideWorkerPaymentAction&&<button className="tpd-btn"'));

assert.match(explore, /<ContractorTeamDashboardPage profileId=\{profileId\} displayName=\{null\} teamNumber=\{teamNumber\}/);
assert.match(explore, /<ContractorTeamPage profileId=\{profileId\} teamNumber=\{teamNumber\}/);
assert.match(explore, /hideDistributionNavigation/);
assert.doesNotMatch(explore, /Team Worker Overview|Legacy Team Workspace Route|Open existing screen|Open screen|expandedRouteKey/);

const overview = read('./pages/ContractorOverviewPage.tsx');
const teamDashboard = read('./pages/ContractorTeamDashboardPage.tsx');
const workerNavigation = read('../../features/worker/components/WorkerNavigation.tsx');
const teamPage = read('./pages/ContractorTeamPage.tsx');
const addMembers = read('./components/ContractorAddMembersWorkflow.tsx');
const createTeam = read('./components/ContractorCreateTeamWorkflow.tsx');
const teamFinance = read('./pages/ContractorTeamFinancePage.tsx');
const teamPaymentDistribution = read('./pages/TeamPaymentDistributionPanel.tsx');
const companyLotMigration = read('../../../supabase/migrations/20261226100000_contractor_team_company_lot_finance.sql');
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
assert.doesNotMatch(explore, /ContractorTeamSettingsPage|Team Settings|key: 'settings'/, 'Team Settings must not be listed in the Explore directory.');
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
assert.ok(teamDashboard.includes("company_work_status:'pending'|'completed'"), 'Company lots must have a separate pending/completed status.');
assert.match(teamDashboard, /activeSelect=.*company_work_status/);
assert.match(teamDashboard, /mark_contractor_team_company_lot_completed/);
assert.match(teamDashboard, /Mark as Complete/);
assert.match(teamDashboard, /Completed · Payment Due/);
assert.match(companyLotMigration, /company_work_status text not null default 'pending'/);
assert.match(companyLotMigration, /company_completed_at timestamptz/);
assert.ok(companyLotMigration.includes('alter table public.contractor_work_entry_trash'));
assert.ok(companyLotMigration.includes('company_work_status text not null default \'pending\''), 'Trash must retain the company lot status.');
assert.ok(companyLotMigration.includes('company_completed_at = excluded.company_completed_at'), 'Trash snapshots must preserve the completion timestamp.');
assert.ok(companyLotMigration.includes('v_entry.company_work_status,v_entry.company_completed_at'), 'Restoring a lot must restore its original company status.');
assert.match(teamDashboard, /contractor_work_entry_trash.*activeSelect/);

assert.match(companyLotMigration, /mark_contractor_team_company_lot_completed/);
assert.match(companyLotMigration, /get_contractor_team_company_lot_finance_summary/);
assert.match(companyLotMigration, /get_contractor_team_company_lot_finance_history/);
assert.ok(companyLotMigration.includes('t.leader_profile_id=(select auth.uid())'), 'Company lot RPCs must be owner-scoped.');
assert.match(teamPaymentDistribution, /get_contractor_team_company_lot_finance_summary/);
assert.match(teamPaymentDistribution, /get_contractor_team_company_lot_finance_history/);
assert.match(teamPaymentDistribution, /COMPANY LOT VALUE/);
assert.match(teamPaymentDistribution, /COMPANY RECEIVABLE/);
assert.match(teamPaymentDistribution, /Company Lot History/);
assert.ok(teamPaymentDistribution.includes('useOverlayBack(lotHistoryOpen'));
assert.ok(teamPaymentDistribution.includes("hideWorkerPaymentAction?'Company Finance'"));
assert.match(teamPaymentDistribution, /get_contractor_team_company_lot_finance_summary/);
assert.match(teamPaymentDistribution, /const hasReceivable=lotSummary!==null&&hasSummary/);

assert.ok(teamPaymentDistribution.includes('Math.max(0,completedLotValue-companyReceivedValue)'), 'Company receivable must use completed lot value less company receipts.');
assert.ok(teamPaymentDistribution.includes('Finance summary only. Full lot details and photos remain in Team Dashboard.'), 'Finance history must not duplicate dashboard lot details.');
assert.ok(teamPaymentDistribution.includes('type LotHistory={id:string;total:number|string;'), 'Finance lot history must remain amount/status-only.');

assert.doesNotMatch(teamDashboard, /teamNumber\?:/);
assert.match(teamDashboard, /eq\('team_id',resolved\.id\)/);

console.log('Contractor Mode cleanup: duplicate account Trash removed; team-scoped Trash lifecycle and explicit Overview navigation contracts passed.');
