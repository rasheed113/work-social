import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const overview = readFileSync('src/features/worker/pages/WorkerOverviewPage.tsx', 'utf8');
const navigation = readFileSync('src/features/worker/components/WorkerNavigation.tsx', 'utf8');
const router = readFileSync('src/app/Router.tsx', 'utf8');
const sharedNavigationCss = readFileSync('src/app/social-navigation-compact.css', 'utf8');
const workerHouseAuditCss = readFileSync('src/features/worker/worker-workhouse-audit.css', 'utf8');
const aiAssistantMode = readFileSync('src/features/ai/components/WorkSocialAiAssistantWithMode.tsx', 'utf8');

assert.equal(
  overview.includes('nav[aria-label="Worker navigation"]{display:none!important}'),
  false,
  'Personal Overview must not hide the Worker bottom navigation',
);
assert.ok(
  navigation.includes("{ path: '/work/dashboard', label: 'Dashboard', icon: '▦' }"),
  'Dashboard must open the existing Worker Work House / Salary Dashboard route',
);
assert.ok(
  navigation.includes("{ path: '/work', label: 'Overview', icon: '⌂' }"),
  'Overview must open the separate Personal Overview route',
);
assert.ok(
  navigation.includes("label: 'Finance'") && navigation.includes("label: 'Settings'"),
  'Finance and Settings must remain available in the Worker navigation',
);
assert.ok(
  navigation.includes("import '../worker-workhouse-audit.css'") &&
    workerHouseAuditCss.includes('.work-social-router-shell > nav[aria-label="Worker navigation"]') &&
    workerHouseAuditCss.includes('color: var(--work-house-ink) !important') &&
    workerHouseAuditCss.includes('background: #FFFFFF !important'),
  'Worker bottom navigation must use the light Uniform Design System with readable dark labels',
);
assert.ok(
  workerHouseAuditCss.includes('.wn-bottom-nav__item[aria-current="page"]') &&
    workerHouseAuditCss.includes('background: var(--work-house-blue) !important') &&
    workerHouseAuditCss.includes('-webkit-text-fill-color: #FFFFFF !important'),
  'Worker navigation must show a blue active destination with high-contrast white text',
);
assert.ok(
  router.includes("route==='work'?(shouldShowWorkerNavigation(pathname)?<WorkerNavigation homeOnly={pathname.replace(/\\/$/, '')==='/work/diary'}/>:null)"),
  'Worker navigation must remain mounted on Worker routes',
);

assert.ok(
  navigation.includes("WorkerNavigation({homeOnly=false}:{homeOnly?:boolean})") &&
    navigation.includes("homeOnly?[{path:'/',label:'Home',icon:'⌂'}]"),
  'Personal Diary must show only the Home destination while other Worker routes retain their standard navigation',
);

assert.ok(
  !sharedNavigationCss.includes('body:has(.co5-page) nav[aria-label="Contractor navigation"]') &&
    !sharedNavigationCss.includes('body:has(.co5-page) nav[aria-label="Main navigation"]'),
  'Contractor Overview must not globally hide its bottom navigation',
);


const contractorAccount = readFileSync('src/features/contractor/pages/ContractorAccountPage.tsx', 'utf8');
const contractorDashboard = readFileSync('src/features/contractor/pages/ContractorDashboardPage.tsx', 'utf8');

assert.ok(
  navigation.includes("{ path: '/work/contractor?view=dashboard', label: 'Dashboard', icon: '▦' }") &&
    navigation.includes("{ path: '/work/contractor?view=overview', label: 'Overview', icon: '⌂' }") &&
    navigation.includes("{ path: '/work/contractor?view=finance', label: 'Finance', icon: '¤' }") &&
    navigation.includes("{ path: '/work/contractor?view=settings', label: 'Settings', icon: '⚙' }"),
  'Contractor personal navigation must expose four distinct Dashboard, Overview, Finance and Settings destinations',
);
assert.ok(
  contractorAccount.includes("view==='dashboard')return <ContractorDashboardPage/>") &&
    contractorAccount.includes("view==='overview'))return <ContractorOverviewPage"),
  'Contractor Dashboard and Overview must render different page components',
);
assert.ok(
  contractorDashboard.includes("supabase.rpc('get_contractor_overview_phase4')") &&
    contractorDashboard.includes('Operational Dashboard') &&
    contractorDashboard.includes('Production progress'),
  'Contractor Dashboard must render real contractor operational data, not an Overview alias',
);

const workerHouse = readFileSync('src/features/worker/pages/WorkerWorkHousePage.tsx', 'utf8');
const workerTeamDashboard = readFileSync('src/features/worker/pages/WorkerTeamDashboardPage.tsx', 'utf8');
const salaryOverview = readFileSync('src/features/worker/pages/SalaryOverviewPage.tsx', 'utf8');
const contractorOverview = readFileSync('src/features/contractor/pages/ContractorOverviewPage.tsx', 'utf8');
const contractorTeamDetail = readFileSync('src/features/contractor/pages/ContractorTeamDetailPage.tsx', 'utf8');
const contractorTeamPage = readFileSync('src/features/contractor/pages/ContractorTeamPage.tsx', 'utf8');
const teamFinance = readFileSync('src/features/worker/pages/WorkerTeamFinancePage.tsx', 'utf8');
assert.ok(
  navigation.includes("label:'Dashboard'") && navigation.includes("label:'Overview'") &&
    navigation.includes("/work/team-work/${workerTeamNumber}/dashboard") &&
    navigation.includes("/work/team-work/${workerTeamNumber}/overview") &&
    navigation.includes("/work/team-work/${workerTeamNumber}/finance") &&
    navigation.includes("/work/team-work/${workerTeamNumber}/settings"),
  'Work per Job Team navigation must expose four distinct destinations',
);
assert.ok(
  workerHouse.includes("import { WorkerTrash } from '../components/WorkerTrash';") &&
    workerHouse.includes("if (pathname === '/work/trash' && profile.workerProfile?.worker_type !== 'salary_person') return <WorkerTrash />;") &&
    workerHouse.includes("return <WorkerOverviewPage />"),
  'Work per Job / Contract /work/trash must render the real WorkerTrash page before the Overview fallback',
);
assert.ok(
  workerHouse.includes("teamOverviewMatch) return <WorkerTeamDashboardPage />") &&
    workerHouse.includes("teamDashboardMatch) return <TeamDashboardWorkBoundary><WorkerTeamDashboardWorkPageV2 />") &&
    workerTeamDashboard.includes("isOverview ? `${team?.team_name ?? 'Team'} Overview`"),
  'Work per Job Team Dashboard and Overview must render distinct pages',
);
assert.ok(
  navigation.includes("view=team-work&team=${contractorPersonalTeam}") &&
    navigation.includes("view=team-detail&team=${contractorPersonalTeam}") &&
    navigation.includes("view=team-finance&team=${contractorPersonalTeam}") &&
    navigation.includes("view=team-settings&team=${contractorPersonalTeam}") &&
    navigation.includes("teamDashboardAlias=targetView==='team-work'&&currentView==='team-dashboard'") ,
  'Contractor team-scoped personal workspace must retain four correctly connected navigation destinations',
);
assert.ok(
  navigation.includes("view=team-work&team=${resolvedTeamNumber}") &&
    navigation.includes("view=team-detail&team=${resolvedTeamNumber}") &&
    navigation.includes("view=team-finance&team=${resolvedTeamNumber}") &&
    navigation.includes("view=team-settings&team=${resolvedTeamNumber}"),
  'Contractor Team navigation must expose four distinct Dashboard, Overview, Finance and Settings destinations',
);
assert.ok(
  contractorAccount.includes("view==='team-finance'&&teamNumber)return <ContractorTeamFinanceByNumber teamNumber={teamNumber}/>") &&
    contractorAccount.includes("get_contractor_team_context_by_number") &&
    contractorAccount.includes("<ContractorTeamFinancePage teamNumber={String(teamId)}/>") ,
  'Contractor Team Finance must resolve the selected team number to its authorized team ID before rendering',
);

assert.ok(
  navigation.indexOf("{ path: '/work', label: 'Overview'") < navigation.indexOf("{ path: '/work/dashboard', label: 'Dashboard'") &&
    navigation.indexOf("{ path: '/work/contractor?view=overview', label: 'Overview'") < navigation.indexOf("{ path: '/work/contractor?view=dashboard', label: 'Dashboard'"),
  'Overview must occupy the left-most position before Dashboard in Worker and Contractor navigation',
);
assert.ok(
  workerHouse.includes("if (profile.workerProfile?.worker_type === 'salary_person') return <SalaryOverviewPage profileId={session.profileId} />") &&
    salaryOverview.includes("getSalaryMonthSummary(month)") &&
    salaryOverview.includes("getFinalizedSalaryTotals(profileId)") &&
    salaryOverview.includes("listSalaryAllowances(profileId)") &&
    !salaryOverview.includes("navigate('/work/team-work')") &&
    !salaryOverview.includes('My Teams'),
  'Salary Person must render its own salary Overview without Team navigation',
);
assert.ok(
  aiAssistantMode.includes('mode="online"') &&
    !/\boffline\b/i.test(aiAssistantMode) &&
    !/\bauto\b/i.test(aiAssistantMode),
  'Work Social AI must use the online provider only and expose no Offline or AUTO mode controls',
);
assert.ok(
  teamFinance.includes('.wtf-page{background:#F8F9FA!important;color:#111827!important}') &&
    teamFinance.includes('.wtf-card,.wtf-section,.wtf-history-item,.wtf-period-total,.wtf-modal{background:#FFFFFF!important'),
  'Work per Job Team Finance cards and modals must use the light Uniform Design System',
);
assert.ok(
  overview.includes('navigate(\'/work/team-work\')') &&
    overview.includes('Personal Work') &&
    contractorOverview.includes('contractor-team-operations') &&
    contractorOverview.includes('My Teams'),
  'Personal Overview pages must expose direct navigation to personal work and team workspaces',
);
assert.ok(
  workerTeamDashboard.includes('Personal Overview') &&
    workerTeamDashboard.includes('My Teams') &&
    contractorTeamDetail.includes('Personal Overview') &&
    contractorTeamPage.includes('Back to Contractor Overview') &&
    contractorTeamPage.includes('Personal Overview'),
  'Team pages must expose clear navigation back to Personal Overview and team workspace context',
);

const workerTrash = readFileSync('src/features/worker/components/WorkerTrash.tsx', 'utf8');
const workerTrashCss = readFileSync('src/features/worker/components/WorkerTrash.css', 'utf8');
assert.ok(
  workerTrash.includes("import './WorkerTrash.css'") &&
    workerTrash.includes('className="worker-trash-entry-card"') &&
    workerTrash.includes('className="worker-trash-entry-title"') &&
    workerTrash.includes('className="worker-trash-entry-meta"') &&
    workerTrash.includes('className="worker-trash-actions"'),
  'Trash entries must use the dedicated responsive card layout and semantic content classes',
);
assert.ok(
  workerTrashCss.includes('overflow-wrap: anywhere') &&
    workerTrashCss.includes('grid-template-columns: repeat(3, minmax(0, 1fr))') &&
    workerTrashCss.includes('@media (max-width: 560px)') &&
    workerTrashCss.includes('@media (max-width: 360px)') &&
    workerTrashCss.includes('grid-template-columns: 1fr !important'),
  'Trash cards must prevent text overlap and adapt action controls to narrow mobile screens',
);
assert.ok(
  workerTrash.includes('className="worker-trash-hero"') &&
    workerTrash.includes('className="worker-trash-total-card"') &&
    workerTrash.includes('{entries.length}') &&
    workerTrash.includes('className="worker-trash-empty-action"'),
  'Trash must show a professional hero, live total entry count, and a dedicated Empty Trash action card',
);
assert.ok(
  workerTrashCss.includes('.worker-trash-entry-card') &&
    workerTrashCss.includes('padding: 12px 14px !important') &&
    workerTrashCss.includes('min-height: 34px !important') &&
    workerTrashCss.includes('.worker-trash-total-card'),
  'Trash hero and entry cards must use compact professional sizing',
);

console.log('Worker, Contractor, Salary Person, Team navigation, online-only AI and light finance regression tests passed.');


const globalRouter = readFileSync('src/app/Router.tsx', 'utf8');
assert.ok(globalRouter.includes('className="ws-invite-trigger"') && globalRouter.includes('aria-label={c("Invite friends")}'), 'Global header must expose an accessible Invite Friends action');
assert.ok(globalRouter.includes('Copy Invite Link') && globalRouter.includes('shareOnWhatsApp') && globalRouter.includes('More Sharing Options'), 'Invite menu must provide copy, WhatsApp, and native share actions');
assert.ok(globalRouter.includes('window.location.origin') && globalRouter.includes('navigator.share'), 'Invite actions must share the real deployed app origin and use the native share sheet when supported');
assert.ok(globalRouter.includes('https://wa.me/?text=') && globalRouter.includes('navigator.clipboard?.writeText'), 'WhatsApp and clipboard sharing must use working platform APIs');


assert.ok(
  router.includes('const [, setLocationVersion] = useState(() => `${window.location.pathname}${window.location.search}${window.location.hash}`)') &&
    router.includes("window.addEventListener('popstate',sync)") &&
    router.includes("window.addEventListener('work-social:navigation',syncNavigation)") &&
    (router.match(/setLocationVersion\(`/g) ?? []).length === 2,
  'Both browser Back/Forward and app navigation must trigger a render when the URL changes within the shared work route',
);


assert.ok(
  router.includes("import { flushSync } from 'react-dom';") &&
    router.includes('flushSync(()=>{setLocationVersion') &&
    (router.match(/flushSync\(\(\)=>\{/g) ?? []).length === 2,
  'Native navigation and Android/browser Back events must synchronously flush route state before the event returns',
);
