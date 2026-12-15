import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const ticker = read('../../../public/worker-overview-live-ticker.js');
const workerOverview = read('./pages/WorkerOverviewPage.tsx');
const contractor = read('../contractor/pages/ContractorDashboardPage.tsx');
const contractorOverview = read('../contractor/pages/ContractorOverviewPage.tsx');
const salary = read('./pages/SalaryDashboardPage.tsx');

assert.ok(ticker.includes('ticker === lastTickerElement'), 'ticker must re-render when React replaces its DOM node');
assert.ok(ticker.includes('escapeHtml(item)'), 'ticker text must be escaped before HTML rendering');
assert.ok(workerOverview.includes('.wo{background:#F8F9FA!important;color:#111827!important}'), 'Worker Overview must use the approved light page surface');
assert.ok(workerOverview.includes('.wo-hero,.wo-card{background:#FFFFFF!important'), 'Worker Overview cards must use light surfaces');
assert.ok(contractor.includes("fontSize: 10, fontWeight: 900, letterSpacing: '.08em'"), 'Contractor metric labels must remain readable');
assert.ok(contractor.includes('fontSize: 14 }}>{value}'), 'Contractor mini-metric values must be readable');
assert.ok(contractorOverview.includes('.co5-kpis span,.co5-team-metrics span{font-size:9px}'), 'Detailed Contractor Overview labels must remain readable');
assert.ok(contractorOverview.includes('.co5-hero>p{font-size:12px}'), 'Detailed Contractor Overview copy must remain readable');
assert.ok(salary.includes("background: 'linear-gradient(145deg,#eff6ff 0%,#ffffff 55%,#dbeafe 100%)', color: '#111827'"), 'Salary hero must follow the light design system');
console.log('Worker, Contractor and Salary dashboard polish regression checks passed.');
