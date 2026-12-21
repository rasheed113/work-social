import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('./financeHistoryLightGlass2027.css', import.meta.url), 'utf8');
const sources = {
  worker: readFileSync(new URL('../worker/components/WorkerFinance.tsx', import.meta.url), 'utf8'),
  salary: readFileSync(new URL('../worker/pages/SalaryFinancePage.tsx', import.meta.url), 'utf8'),
  salarySetup: readFileSync(new URL('../worker/pages/SalarySetupPage.tsx', import.meta.url), 'utf8'),
  contractor: readFileSync(new URL('../contractor/pages/ContractorFinancePage.tsx', import.meta.url), 'utf8'),
  contractorTeam: readFileSync(new URL('../contractor/pages/ContractorTeamFinancePage.tsx', import.meta.url), 'utf8'),
  workerTeam: readFileSync(new URL('../worker/pages/WorkerTeamFinancePage.tsx', import.meta.url), 'utf8'),
  distribution: readFileSync(new URL('../contractor/pages/TeamPaymentDistributionPanel.tsx', import.meta.url), 'utf8'),
};

for (const [name, source] of Object.entries(sources).filter(([name]) => name !== 'distribution')) {
  assert.ok(source.includes("financeHistoryLightGlass2027.css"), `${name} Finance must load the shared Light Glass stylesheet`);
}

assert.ok(sources.worker.includes('worker-finance-page'), 'Worker Finance root scope must remain present');
assert.ok(sources.salary.includes('salary-finance-page'), 'Salary Finance must expose a dedicated visual scope');
assert.ok(sources.salarySetup.includes('salary-setup-page'), 'Salary Setup child screen must retain its dedicated visual scope');
assert.ok(sources.contractor.includes('contractor-finance-page'), 'Contractor Finance must expose a dedicated visual scope');
assert.ok(sources.contractorTeam.includes('TeamPaymentDistributionPanel'), 'Contractor Team Finance must retain the real Payment Distribution nested screen');
assert.ok(sources.workerTeam.includes('showReceivedHistory') && sources.workerTeam.includes('showPayments'), 'Worker Team Finance received and payment history dialogs must remain present');
assert.ok(sources.contractor.includes("setDetail('Payable')") && sources.contractor.includes("setDetail('Coverage')"), 'Contractor Finance metric history triggers must remain wired');
assert.ok(sources.distribution.includes("openHistory('received')") && sources.distribution.includes("openHistory('paid')"), 'Team Payment Distribution received and paid history cards must remain wired');
assert.ok(sources.distribution.includes('overallHistory') && sources.distribution.includes('modalHistory'), 'Overall and filtered payment histories must remain data-backed');
assert.ok(sources.distribution.includes('trashOpen') && sources.distribution.includes('restoreTrash') && sources.distribution.includes('permanentlyDeleteTrash'), 'Payment Distribution trash lifecycle must remain present');

for (const selector of ['.worker-finance-page', '.salary-finance-page', '.salary-setup-page', '.contractor-finance-page', '.tf-page', '.wtf-page', '.tpd-page']) {
  assert.ok(css.includes(selector), `Shared Finance stylesheet must scope ${selector}`);
}
assert.ok(css.includes('max-height: min(88dvh, 760px)'), 'Finance history dialogs must fit within the visible viewport');
assert.ok(css.includes('.salary-setup-page [role="dialog"]'), 'Salary Setup custom pickers must remain scrollable within the viewport');
assert.ok(css.includes('.contractor-finance-page [role="dialog"] > section'), 'Contractor Finance modal content must scroll without clipping the full-screen backdrop');
assert.ok(css.includes('overscroll-behavior: contain'), 'Nested history dialogs must contain their own scrolling');
assert.ok(css.includes('env(safe-area-inset-bottom)'), 'Finance dialogs must respect bottom safe areas');
assert.ok(css.includes('prefers-reduced-motion: reduce'), 'Finance surfaces must respect reduced-motion preferences');
assert.ok(!css.includes('position: sticky'), 'Finance modernization must not introduce sticky action bars');
assert.ok(!css.includes('scrollIntoView') && !css.includes('scrollTo('), 'Finance modernization must not force aggressive auto-scroll');

console.log('Finance Light Glass 2027 regression checks passed.');
