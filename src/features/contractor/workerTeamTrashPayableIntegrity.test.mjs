import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const migration = read('../../../supabase/migrations/20261215183000_contractor_team_work_independent_delete_and_disputes.sql');
const contractorTrash = read('./components/ContractorTeamTrash.tsx');
const workerTeamWork = read('../worker/pages/WorkerTeamDashboardWorkPageV2.tsx');
const contractorFinance = read('./pages/ContractorTeamFinancePage.tsx');

// Contractor deletion is an independent state and never changes the Worker-owned lifecycle_state.
assert.match(migration, /add column if not exists contractor_deleted_at timestamptz/i);
assert.match(migration, /add column if not exists contractor_permanently_deleted_at timestamptz/i);
const contractorDelete = migration.match(/create or replace function public\.trash_contractor_team_work_entry[\s\S]*?\$\$;/i)?.[0] ?? '';
assert.ok(contractorDelete, 'Contractor-side trash RPC must exist');
assert.match(contractorDelete, /contractor_deleted_at=now\(\)/i);
assert.doesNotMatch(contractorDelete, /lifecycle_state\s*=/i);
assert.match(contractorDelete, /payable_amount=0/i);

// Restore brings back the original amount from the preserved canonical Worker entry.
const restore = migration.match(/create or replace function public\.restore_contractor_team_work_entry[\s\S]*?\$\$;/i)?.[0] ?? '';
assert.match(restore, /contractor_deleted_at=null/i);
assert.match(restore, /payable_amount=v_total/i);
assert.match(restore, /recalculate_contractor_team_payable/i);
const workerTrash = migration.match(/create or replace function public\\.trash_worker_team_work_entry[\\s\\S]*?\\$\\$;/i)?.[0] ?? '';
assert.match(workerTrash, /lifecycle_state='trashed'/i);
assert.match(workerTrash, /payable_amount=0/i);
const workerRestore = migration.match(/create or replace function public\\.restore_worker_team_work_entry[\\s\\S]*?\\$\\$;/i)?.[0] ?? '';
assert.match(workerRestore, /lifecycle_state='active'/i);
assert.match(workerRestore, /contractor_deleted_at is null/i);

// Permanent Contractor removal is a tombstone, not a physical deletion of Worker data.
const permanent = migration.match(/create or replace function public\.permanently_remove_contractor_team_work_entry[\s\S]*?\$\$;/i)?.[0] ?? '';
assert.match(permanent, /contractor_permanently_deleted_at=now\(\)/i);
assert.doesNotMatch(permanent, /delete\s+from\s+public\.worker_team_work_entries/i);
assert.doesNotMatch(migration, /drop constraint contractor_team_worker_payables_work_entry_id_fkey/i);

// Worker can dispute their own Contractor-deleted entry; Contractor can read pending disputes.
assert.match(migration, /submit_contractor_team_work_entry_dispute/i);
assert.match(migration, /get_contractor_team_work_entry_disputes/i);
assert.match(migration, /contractor_team_work_entry_disputes_pending_idx/i);

// Contractor active dashboard excludes Contractor-deleted entries while Worker history/totals remain independent.
assert.match(migration, /e\.contractor_deleted_at is null/i);
assert.match(workerTeamWork, /contractor_deleted_at/);
assert.match(workerTeamWork, /else entryQuery=entryQuery\\.is\\('contractor_deleted_at',null\\)/);
assert.match(workerTeamWork, /submit_contractor_team_work_entry_dispute/);
assert.match(workerTeamWork, /Dispute Contractor Deletion/);
assert.match(workerTeamWork, /else entryQuery=entryQuery\.is\('contractor_deleted_at',null\)/);
assert.match(workerTeamWork, /contractor_deleted_at/);

// UI uses dedicated Contractor-side restore/permanent-remove controls, not Worker Trash RPCs.
assert.match(contractorTrash, /restore_contractor_team_work_entry/);
assert.match(contractorTrash, /permanently_remove_contractor_team_work_entry/);
assert.match(contractorTrash, /get_contractor_team_work_entry_disputes/);
assert.doesNotMatch(contractorTrash, /restore_worker_team_work_entry/);
assert.doesNotMatch(contractorTrash, /delete_worker_team_work_entry_permanently/);

// Finance still reads the real Team Finance database APIs; the payable amount is zeroed at Contractor delete.
assert.match(contractorFinance, /get_contractor_team_worker_payables_by_team_id/);
assert.match(contractorFinance, /get_contractor_team_finance_summary_by_team_id/);

console.log('Contractor-side Team Work deletion preserves Worker records, removes Contractor payable amounts, supports disputes and restores.');