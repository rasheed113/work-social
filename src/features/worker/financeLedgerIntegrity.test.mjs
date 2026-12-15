import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(path, 'utf8');
const financeApi = read('src/features/worker/api/finance.ts');
const salaryApi = read('src/features/worker/api/salary.ts');
const salaryPage = read('src/features/worker/pages/SalaryFinancePage.tsx');
const workerFinance = read('src/features/worker/hooks/useWorkerFinance.ts');
const teamFinance = read('src/features/contractor/pages/ContractorTeamFinancePage.tsx');
const expenseTransactions = read('src/features/expense-manager/data/expenseManagerTransactions.ts');
const ledgerMigration = read('supabase/migrations/20261215170000_finance_ledger_integrity.sql');
const periodMigration = read('supabase/migrations/20261215171000_finance_period_and_salary_policy_fixes.sql');

assert.ok((financeApi.match(/is\('source_payment_id', null\)/g) ?? []).length >= 3,
  'Worker Personal Finance summary, history and received records must exclude contractor-sourced team payments');
assert.match(salaryApi, /is\('source_payment_id', null\)/,
  'Salary Person receipts must not absorb contractor team payments');
assert.match(salaryApi, /revise_salary_policy/,
  'Salary policy edits must use the effective-dated revision RPC');
assert.match(salaryApi, /get_salary_person_month_allowance_total/,
  'Salary Finance must load the server-calculated eligible allowance total');
assert.match(workerFinance, /scaledAmount\(row\.total_earnings\)/,
  'combined Worker Finance must use decimal-safe arithmetic');
assert.doesNotMatch(workerFinance, /Number\(row\.total_earnings/,
  'combined Worker Finance must not coerce database numeric totals to floating point');
assert.match(teamFinance, /record_contractor_team_worker_payment_batch_by_team_id/,
  'multi-payable Team Finance payments must be submitted as one atomic RPC');
assert.doesNotMatch(teamFinance, /for\s*\(const \[i,id\] of ids\.entries\(\)\)/,
  'Team Finance must not create separate independently committed payment RPCs');
assert.match(expenseTransactions, /\.range\(offset,offset\+499\)/,
  'Expense Manager transaction history must be paginated beyond the API row limit');
assert.match(ledgerMigration, /after update of quantity, rate on public\.worker_team_work_entries/,
  'edited Team Work must synchronize its payable');
assert.match(ledgerMigration, /record_contractor_team_worker_payment_batch_by_team_id/,
  'the database must expose an atomic payment allocation function');
assert.match(periodMigration, /join cohort c on c\.id=pm\.payable_id/,
  'outstanding due must follow the original payable cohort, not only same-period cash activity');
assert.match(periodMigration, /revise_salary_policy/,
  'historical salary policies must be revised by effective date rather than overwritten');
assert.match(periodMigration, /v_old\.salary_start_date >= current_date/,
  'same-day or future Salary policy edits must not be pushed into a later day');
assert.match(periodMigration, /greatest\(sp\.salary_start_date,b\.s\)/,
  'monthly salary calculations must split the month by effective policy dates');
assert.match(periodMigration, /v_present>0 and v_absent=0/,
  'present-only monthly allowances must not be paid when absences exist');
assert.ok(salaryPage.includes('setStartDate(policyResult.data?.salary_start_date)'),
  'Salary Setup must retain the effective date returned by the server');
  'Salary Setup must retain the effective date returned by the server');
assert.match(expenseTransactions, /order\('id',\{ascending:false\}\)/,
  'Expense Manager pagination must have a stable final tie-breaker');
assert.match(periodMigration, /get_salary_person_month_allowance_total/,
  'eligible salary allowances must have a server-side monthly calculation');

// Keep these assertions in the repository-wide npm test gate.\nconsole.log('Finance ledger integrity regression tests passed.');
