import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync('src/features/work-dashboards-light-glass-2027.css', 'utf8');
const worker = readFileSync('src/features/worker/components/WorkerHome.tsx', 'utf8');
const salary = readFileSync('src/features/worker/pages/SalaryDashboardPage.tsx', 'utf8');
const contractor = readFileSync('src/features/contractor/pages/ContractorDashboardPage.tsx', 'utf8');
const contractorTeam = readFileSync('src/features/contractor/components/ContractorPersonalDashboard.tsx', 'utf8');
const workerTeam = readFileSync('src/features/worker/pages/WorkerTeamDashboardWorkPageV2.tsx', 'utf8');
const workerEntry = readFileSync('src/features/worker/components/WorkerNewWorkEntryModal.tsx', 'utf8');
const customize = readFileSync('src/features/worker/components/WorkerDashboardCustomize.tsx', 'utf8');
const contractorEntry = readFileSync('src/features/contractor/components/ContractorNewEntryModal.tsx', 'utf8');
const contractorEdit = readFileSync('src/features/contractor/components/ContractorEntryEditModal.tsx', 'utf8');

for (const [name, source] of [
  ['Worker Personal Dashboard', worker],
  ['Salary Dashboard', salary],
  ['Contractor Personal Dashboard', contractor],
  ['Contractor Team Dashboard', contractorTeam],
  ['Worker Team Dashboard', workerTeam],
]) {
  assert.match(source, /work-dashboards-light-glass-2027\.css/, name + ' must load the shared Light Glass 2027 dashboard stylesheet');
}

assert.match(worker, /WorkerNewWorkEntryModal/, 'Worker dashboard must retain its real New Work Entry flow');
assert.match(salary, /saveAttendanceEntry|saveAttendance/, 'Salary dashboard must retain real attendance saving');
assert.match(salary, /saveOvertimeEntry|saveOvertime/, 'Salary dashboard must retain real overtime saving');
assert.match(contractorTeam, /ContractorNewEntryModal/, 'Contractor Team Dashboard must retain its real New Entry flow');
assert.match(contractorTeam, /ContractorEntryEditModal/, 'Contractor Team Dashboard must retain its real Edit Entry flow');
assert.match(workerTeam, /NEW TEAM WORK ENTRY|Add New Entry/, 'Worker Team Dashboard must retain its New Entry flow');
assert.match(customize, /ws-dashboard-customize-backdrop[\\s\\S]*ws-dashboard-customize-modal/, 'Dashboard card customization must use the scoped responsive dialog');
assert.match(workerEntry, /new-entry-surface ws-keyboard-scroll-space/, 'Worker New Entry modal must remain keyboard-aware');
assert.match(contractorEntry, /contractor-entry ws-keyboard-scroll-space/, 'Contractor New Entry modal must remain keyboard-aware');
assert.match(contractorEdit, /cex-modal ws-keyboard-scroll-space/, 'Contractor Edit Entry modal must remain keyboard-aware');

for (const selector of [
  'worker-home__hero',
  'salary-dashboard-card',
  'ws-contractor-personal-dashboard',
  'contractor-dashboard .cd-card',
  'twd-card',
  'ws-dashboard-customize-modal',
  '.new-entry-surface',
  '.contractor-entry',
  '.cex-modal',
]) {
  assert.ok(css.includes(selector), 'Shared dashboard stylesheet must cover ' + selector);
}

assert.match(css, /--ws-visual-viewport-height,100dvh/, 'Entry dialogs must size against the visible viewport while the keyboard is open');
assert.match(css, /overflow-y:auto!important/, 'Entry dialogs must allow manual scrolling while the keyboard is open');
assert.match(css, /padding-bottom:max\(/, 'Entry dialogs must retain scrollable space after the final action');
assert.doesNotMatch(css, /position:\s*sticky/, 'Dashboard action buttons must not become sticky');

console.log('Five dashboard Light Glass and keyboard-scroll regression checks passed.');
