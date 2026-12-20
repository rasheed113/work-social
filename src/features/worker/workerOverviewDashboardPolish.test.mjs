import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const ticker = read('../../../public/worker-overview-live-ticker.js');
const workerOverview = read('./pages/WorkerOverviewPage.tsx');
const contractor = read('../contractor/pages/ContractorDashboardPage.tsx');
const contractorOverview = read('../contractor/pages/ContractorOverviewPage.tsx');
const salary = read('./pages/SalaryDashboardPage.tsx');
const salaryOverview = read('./pages/SalaryOverviewPage.tsx');
const teamDashboard = read('./pages/WorkerTeamDashboardPage.tsx');
const expenseOverview = read('../expense-manager/components/ExpenseOverviewDashboard.tsx');

assert.ok(ticker.includes('ticker === lastTickerElement'), 'ticker must re-render when React replaces its DOM node');
assert.ok(ticker.includes('escapeHtml(item)'), 'ticker text must be escaped before HTML rendering');
assert.ok(workerOverview.includes('background:radial-gradient(ellipse at 8% 0%,rgba(34,211,238,.12),transparent 34%)') && workerOverview.includes('linear-gradient(180deg,#f8fbff 0%,#f4f7fb 52%,#f8fafc 100%)') && workerOverview.includes('color:var(--wo-ink)'), 'Worker Overview must use the approved light page surface');
assert.ok(workerOverview.includes('.wo-hero,.wo-card{position:relative;isolation:isolate;overflow:hidden;') && workerOverview.includes('background:linear-gradient(145deg,rgba(255,255,255,.96),rgba(248,251,255,.92) 58%,rgba(239,248,255,.94))'), 'Worker Overview cards must use translucent light glass surfaces');
assert.ok(contractor.includes("fontSize: 10, fontWeight: 900, letterSpacing: '.08em'"), 'Contractor metric labels must remain readable');
assert.ok(contractor.includes('fontSize: 14 }}>{value}'), 'Contractor mini-metric values must be readable');
assert.ok(contractorOverview.includes('.co5-context,.co5-section-head small,.co5-kicker,.co5-section-head>span,'), 'Detailed Contractor Overview labels must use the final readable type scale');
assert.ok(contractorOverview.includes('.co5-hero>p,.co5-kpis small,.co5-remaining small,.co5-summary small,'), 'Detailed Contractor Overview supporting copy must remain readable');
assert.ok(salary.includes("background: 'linear-gradient(145deg,#eff6ff 0%,#ffffff 55%,#dbeafe 100%)', color: '#111827'"), 'Salary hero must follow the light design system');
assert.ok(salaryOverview.includes('fontSize:11'), 'Salary Overview labels and supporting text must use readable sizes');
assert.ok(teamDashboard.includes('.td-card strong{font-size:14px!important}'), 'Worker Team Dashboard card values must remain readable');
assert.ok(expenseOverview.includes('.expense-overview__row-title{font-size:12px}'), 'Expense Overview transaction titles must remain readable');
assert.ok(expenseOverview.includes('.expense-overview__balance-meta{font-size:12px;color:#e5e7eb}'), 'Expense Overview balance card supporting text must have readable contrast');
console.log('All Worker, Contractor, Salary and Expense overview-card readability checks passed.');
