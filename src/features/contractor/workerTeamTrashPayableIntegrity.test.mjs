import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const migration = read('../../../supabase/migrations/20261215183000_preserve_team_payables_on_work_purge.sql');
const purgeFunction = read('../../../supabase/migrations/20260909115000_team_work_trash_owner_controls_v1.sql');
const paymentSync = read('../../../supabase/migrations/20260910090617_contractor_team_finance_payment_edit_delete.sql');
const financePage = read('./pages/ContractorTeamFinancePage.tsx');
const teamTrash = read('./components/ContractorTeamTrash.tsx');

// A permanently purged Work entry must remove its Contractor earning/payable.
assert.match(migration, /foreign key \(work_entry_id\)[\s\S]*references public\.worker_team_work_entries\(id\)[\s\S]*on delete cascade/i);
assert.match(migration, /drop constraint contractor_team_worker_payables_work_entry_id_fkey/i);

// Preserve cash-payment audit rows, but mark them deleted and detach them from the removed payable.
assert.match(migration, /alter column payable_id drop not null/i);
assert.match(migration, /foreign key \(payable_id\)[\s\S]*references public\.contractor_team_worker_payables\(id\)[\s\S]*on delete set null/i);
assert.match(migration, /soft_delete_contractor_payments_before_payable_delete/i);
assert.match(migration, /set deleted_at = coalesce\(deleted_at, now\(\)\)/i);
assert.match(migration, /before delete on public\.contractor_team_worker_payables/i);

// Existing payment sync trigger soft-deletes derived Worker Finance receipts when a payment is soft-deleted.
assert.match(paymentSync, /if new\.deleted_at is not null then update public\.worker_finance_received set deleted_at=coalesce\(deleted_at,now\(\)\) where source_payment_id=new\.id/i);

// Owner-authorized permanent purge remains scoped to trashed entries owned by this Contractor.
const purge = purgeFunction.match(/create or replace function public\.delete_worker_team_work_entry_permanently[\s\S]*?\$\$;/i)?.[0] ?? '';
assert.ok(purge, 'Owner-authorized permanent Team Work purge RPC must remain present');
assert.match(purge, /lifecycle_state='trashed'/i);
assert.match(purge, /t\.leader_profile_id=\(select auth\.uid\(\)\)/i);

// Existing UI action and finance queries remain connected to the protected database APIs.
assert.match(teamTrash, /delete_worker_team_work_entry_permanently/);
assert.match(financePage, /get_contractor_team_worker_payables_by_team_id/);
assert.match(financePage, /get_contractor_team_worker_payment_history_by_team_id/);

console.log('Permanent Team Work deletion removes Contractor earnings and soft-deletes linked Worker receipts while retaining payment audit rows.');
