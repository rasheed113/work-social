import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const overview = readFileSync('src/features/worker/pages/WorkerOverviewPage.tsx', 'utf8');
const navigation = readFileSync('src/features/worker/components/WorkerNavigation.tsx', 'utf8');
const router = readFileSync('src/app/Router.tsx', 'utf8');
const sharedNavigationCss = readFileSync('src/app/social-navigation-compact.css', 'utf8');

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
  navigation.includes('.work-social-router-shell > nav.wn-bottom-nav .wn-bottom-nav__item,.work-social-router-shell > nav.wn-bottom-nav .wn-bottom-nav__item span{color:#FFFFFF!important;-webkit-text-fill-color:#FFFFFF!important;opacity:1!important}'),
  'Worker bottom navigation labels must retain readable high-contrast text',
);
assert.ok(
  navigation.includes("background:active?'#1D4ED8':'#1F2937'") && navigation.includes("nav.wn-bottom-nav{background:#111827!important") && navigation.includes("[aria-current='page']{color:#FFFFFF!important"),
  'Worker navigation must use visible dark surfaces and a distinct active state',
);
assert.ok(
  router.includes("route==='work'?<WorkerNavigation/>"),
  'Worker navigation must remain mounted on Worker routes',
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

console.log('Worker, Contractor and Personal Overview navigation regression tests passed.');
