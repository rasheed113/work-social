import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const migration = read('../../../supabase/migrations/20261215183000_preserve_team_payables_on_work_purge.sql');
const purgeFunction = read('../../../supabase/migrations/20260909115000_team_work_trash_owner_controls_v1.sql');
const financePage = read('./pages/ContractorTeamFinancePage.tsx');
const teamTrash = read('./components/ContractorTeamTrash.tsx');

assert.match(migration, /alter column work_entry_id drop not null/i);
assert.match(migration, /drop constraint contractor_team_worker_payables_work_entry_id_fkey/i);
assert.match(migration, /foreign key \(work_entry_id\)[\s\S]*references public\.worker_team_work_entries\(id\)[\s\S]*on delete set null/i);
assert.match(migration, /payable and payment rows/i);

// Permanent purge still deletes only the trashed canonical work row.
// PostgreSQL detaches the payable FK; the payable and payment rows are not deleted.
const purge = purgeFunction.match(/create or replace function public\.delete_worker_team_work_entry_permanently[\s\S]*?\$\$;/i)?.[0] ?? '';
assert.ok(purge, 'Owner-only permanent Team Work purge RPC must remain present');
assert.match(purge, /lifecycle_state='trashed'/i);
assert.match(purge, /t\.leader_profile_id=\(select auth\.uid\(\)\)/i);
assert.doesNotMatch(purge, /delete from public\.contractor_team_worker_payables/i);
assert.doesNotMatch(migration, /delete from public\.contractor_team_worker_(payables|payments)/i);

// Existing UI action continues to use the protected database RPC.
assert.match(teamTrash, /delete_worker_team_work_entry_permanently/);
// Finance continues to use payable IDs and payable/payment history independently of source work IDs.
assert.match(financePage, /get_contractor_team_worker_payables_by_team_id/);
assert.match(financePage, /get_contractor_team_worker_payment_history_by_team_id/);

console.log('Team Work permanent Trash purge preserves Contractor payable and payment ledger regression checks passed.');
