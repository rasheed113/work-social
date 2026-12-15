import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ticker = readFileSync(new URL('../../../public/worker-overview-live-ticker.js', import.meta.url), 'utf8');
const workerOverview = readFileSync(new URL('./pages/WorkerOverviewPage.tsx', import.meta.url), 'utf8');
const contractor = readFileSync(new URL('../contractor/pages/ContractorDashboardPage.tsx', import.meta.url), 'utf8');
const salary = readFileSync(new URL('./pages/SalaryDashboardPage.tsx', import.meta.url), 'utf8');

assert.match(ticker, /ticker === lastTickerElement/, 'ticker must re-render when React replaces its DOM node');
assert.match(ticker, /escapeHtml\\(item\\)/, 'ticker text must be escaped before HTML rendering');
assert.match(workerOverview, /\.wo\\{background:#F8F9FA!important;color:#111827!important\\}/, 'Worker Overview must use the approved light page surface');
assert.match(workerOverview, /\.wo-hero,\.wo-card\\{background:#FFFFFF!important/, 'Worker Overview cards must use light surfaces');
assert.match(contractor, /fontSize: 10, fontWeight: 900, letterSpacing: '\\.08em'/, 'Contractor metric labels must remain readable');
assert.match(contractor, /fontSize: 14 }}>\\{value\\}/, 'Contractor mini-metric values must be readable');
assert.match(salary, /background: 'linear-gradient\\(145deg,#eff6ff 0%,#ffffff 55%,#dbeafe 100%\\)', color: '#111827'/, 'Salary hero must follow the light design system');
console.log('Worker, Contractor and Salary dashboard polish regression checks passed.');
