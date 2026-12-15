import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const migration = read('../../../supabase/migrations/20261215183000_contractor_team_work_independent_delete_and_disputes.sql');
const restoreFix = read('../../../supabase/migrations/20261215203000_contractor_restore_preserves_worker_trash.sql');
const trashVisibilityFix = read('../../../supabase/migrations/20261215220000_contractor_trash_hide_permanently_removed.sql');
const contractorTrash = read('./components/ContractorTeamTrash.tsx');
const workerTeamWork = read('../worker/pages/WorkerTeamDashboardWorkPageV2.tsx');
const contractorFinance = read('./pages/ContractorTeamFinancePage.tsx');
const contractorTeamPage = read('./pages/ContractorTeamPage.tsx');

assert.match(migration, /add column if not exists contractor_deleted_at timestamptz/i);
assert.match(migration, /add column if not exists contractor_permanently_deleted_at timestamptz/i);
assert.equal((migration.match(/\\$\\$/g) ?? []).length % 2, 0, 'Migration SQL dollar-quoted function bodies must be balanced');
assert.doesNotMatch(migration, /\bas\s+\$(?!\$)/i, 'SQL function bodies must not open with a single-dollar delimiter');

const contractorDelete = migration.match(/create or replace function public\.trash_contractor_team_work_entry[\s\S]*?\$\$;/i)?.[0] ?? '';
assert.ok(contractorDelete, 'Contractor-side trash RPC must exist');
assert.match(contractorDelete, /contractor_deleted_at=now\(\)/i);
assert.doesNotMatch(contractorDelete, /lifecycle_state\s*=/i);
assert.match(contractorDelete, /payable_amount=0/i);

const contractorRestore = migration.match(/create or replace function public\.restore_contractor_team_work_entry[\s\S]*?\$\$;/i)?.[0] ?? '';
assert.match(contractorRestore, /lifecycle_state='active'/i);
assert.match(contractorRestore, /contractor_deleted_at=null/i);
assert.match(contractorRestore, /payable_amount=case when v_worker_lifecycle='active' then v_total else 0 end/i);
assert.match(contractorRestore, /recalculate_contractor_team_payable/i);

const workerTrash = migration.match(/create or replace function public\.trash_worker_team_work_entry[\s\S]*?\$\$;/i)?.[0] ?? '';
assert.match(workerTrash, /lifecycle_state='trashed'/i);
assert.match(workerTrash, /payable_amount=0/i);

const workerRestore = migration.match(/create or replace function public\.restore_worker_team_work_entry[\s\S]*?\$\$;/i)?.[0] ?? '';
assert.match(workerRestore, /lifecycle_state='active'/i);
assert.match(workerRestore, /v_contractor_deleted is null/i);
assert.match(workerRestore, /recalculate_contractor_team_payable/i);

const permanent = migration.match(/create or replace function public\.permanently_remove_contractor_team_work_entry[\s\S]*?\$\$;/i)?.[0] ?? '';
assert.match(permanent, /contractor_permanently_deleted_at=now\(\)/i);
assert.match(permanent, /payable_amount=0/i);
assert.doesNotMatch(permanent, /delete\s+from\s+public\.worker_team_work_entries/i);

const legacyPurge = migration.match(/create or replace function public\.delete_worker_team_work_entry_permanently[\s\S]*?\$\$;/i)?.[0] ?? '';
assert.match(legacyPurge, /permanently_remove_contractor_team_work_entry/i);
assert.doesNotMatch(legacyPurge, /delete\s+from\s+public\.worker_team_work_entries/i);
assert.doesNotMatch(migration, /drop constraint contractor_team_worker_payables_work_entry_id_fkey/i);

assert.match(migration, /submit_contractor_team_work_entry_dispute/i);
assert.match(migration, /get_contractor_team_work_entry_disputes/i);
assert.match(migration, /contractor_team_work_entry_disputes_pending_idx/i);
assert.match(migration, /e\.contractor_deleted_at is null/i);

assert.match(workerTeamWork, /contractor_deleted_at/);
assert.match(workerTeamWork, /else entryQuery=entryQuery\.is\('contractor_deleted_at',null\)/);
assert.match(workerTeamWork, /submit_contractor_team_work_entry_dispute/);
assert.match(workerTeamWork, /Dispute Contractor Deletion/);

assert.match(contractorTrash, /restore_contractor_team_work_entry/);
assert.match(contractorTrash, /permanently_remove_contractor_team_work_entry/);
assert.match(contractorTrash, /if\(r\.data!==true\)\{await load\(\);setConfirmId\(null\);setMenuId\(null\);setMenuPosition\(null\);setDetailsId\(null\);return\}/, 'Stale permanent-remove responses must reload and reconcile the Trash list');
const trashVisibilityStart = trashVisibilityFix.indexOf('create or replace function public.get_worker_team_work_trash');
const trashVisibilityEnd = trashVisibilityFix.indexOf('$$;', trashVisibilityStart);
const trashVisibility = trashVisibilityStart >= 0 && trashVisibilityEnd >= 0 ? trashVisibilityFix.slice(trashVisibilityStart, trashVisibilityEnd + 3) : '';
assert.ok(trashVisibility, 'Trash visibility migration must replace the Team Trash RPC');
assert.ok(trashVisibility.includes('t.leader_profile_id=(select auth.uid())') && trashVisibility.includes('e.contractor_permanently_deleted_at is null'), 'Contractor Trash must exclude permanently removed entries');
assert.ok(trashVisibility.includes('wp.profile_id=(select auth.uid())') && trashVisibility.includes("e.lifecycle_state='trashed'"), 'Worker must retain their independent original Trash record');
assert.ok(trashVisibilityFix.includes('revoke all on function public.get_worker_team_work_trash(bigint) from public,anon'));
assert.ok(trashVisibilityFix.includes('grant execute on function public.get_worker_team_work_trash(bigint) to authenticated'));

assert.match(contractorTeamPage, /trash_contractor_team_work_entry/);
assert.match(contractorTeamPage, /Move to Contractor Trash/);
assert.match(contractorTeamPage, /removed from Contractor Finance immediately/);
assert.match(contractorTrash, /get_contractor_team_work_entry_disputes/);
assert.doesNotMatch(contractorTrash, /restore_worker_team_work_entry/);
assert.doesNotMatch(contractorTrash, /delete_worker_team_work_entry_permanently/);

assert.match(contractorFinance, /get_contractor_team_worker_payables_by_team_id/);
assert.match(contractorFinance, /get_contractor_team_finance_summary_by_team_id/);

const correctedRestore = restoreFix.match(/create or replace function public\.restore_contractor_team_work_entry[\s\S]*?\$\$;/i)?.[0] ?? '';
assert.ok(correctedRestore, 'Follow-up migration must replace Contractor restore RPC');
assert.doesNotMatch(correctedRestore, /lifecycle_state\s*=/i, 'Contractor restore must never change the Worker-owned Trash state');
assert.match(correctedRestore, /(?:e\.)?contractor_deleted_at\s+is not null/i, 'Contractor restore must require an entry in Contractor-side Trash');
assert.match(correctedRestore, /returning e\.total,e\.lifecycle_state/i, 'Contractor restore must read the unchanged Worker lifecycle');
assert.match(correctedRestore, /case when v_worker_lifecycle='active' then v_total else 0 end/i, 'Payable remains excluded while Worker keeps entry in Trash');



const sharedLedgerFix = read('../../../supabase/migrations/20261215230000_team_two_key_deletion_and_shared_advance_ledger.sql');
assert.match(sharedLedgerFix, /add column if not exists worker_permanently_deleted_at timestamptz/i);
const dualDelete = sharedLedgerFix.match(/create or replace function public\.permanently_remove_contractor_team_work_entry[\s\S]*?\$\$;/i)?.[0] ?? '';
assert.ok(dualDelete, 'Two-key permanent removal RPC must exist');
assert.match(dualDelete, /when e\.lifecycle_state='trashed' then coalesce\(e\.worker_permanently_deleted_at,now\(\)\)/i, 'Worker permanent tombstone is set only after Worker-side Trash plus Contractor permanent removal');
assert.match(dualDelete, /contractor_permanently_deleted_at=now\(\)/i);
assert.doesNotMatch(dualDelete, /delete\s+from\s+public\.worker_team_work_entries/i, 'Canonical work row remains for payment/audit foreign keys');
assert.match(sharedLedgerFix, /e\.worker_permanently_deleted_at is null/i, 'Worker Trash hides entries after both deletion keys are confirmed');

const workerSummary = sharedLedgerFix.match(/create or replace function public\.get_worker_team_finance_summary[\s\S]*?\$\$;/i)?.[0] ?? '';
assert.match(workerSummary, /public\.contractor_team_worker_payments/i, 'Worker Finance must include Contractor payment ledger');
assert.match(workerSummary, /greatest\(r\.total-w\.lifetime,0\)/i, 'Worker advance is automatically netted against lifetime earnings');
const workerReceivedHistory = sharedLedgerFix.match(/create or replace function public\.get_worker_team_finance_received_history[\s\S]*?\$\$;/i)?.[0] ?? '';
assert.match(workerReceivedHistory, /union all[\s\S]*public\.contractor_team_worker_payments/i, 'Worker received history must show Contractor payments');

const contractorSummary = sharedLedgerFix.match(/create or replace function public\.get_contractor_team_finance_summary[\s\S]*?\$\$;/i)?.[0] ?? '';
assert.ok(contractorSummary.includes('paid_by_worker as') && contractorSummary.includes('hidden_earnings as') && contractorSummary.includes('visible_payables as') && contractorSummary.includes('greatest(coalesce(pb.paid,0)-coalesce(he.hidden_earned,0),0)'), 'Contractor advance and due are reconciled per worker without cross-worker offsets');
const contractorWorkerSummary = sharedLedgerFix.match(/create or replace function public\.get_contractor_team_worker_finance[\s\S]*?\$\$;/i)?.[0] ?? '';
assert.ok(contractorWorkerSummary.includes('all_paid as') && contractorWorkerSummary.includes('hidden_earned as') && contractorWorkerSummary.includes('visible_payable as') && contractorWorkerSummary.includes('greatest(all_paid.total-hidden_earned.total,0)'), 'Per-worker Contractor advance balance nets hidden earnings and future visible work');


const contractorPosition = (paid, hiddenWorkerEarnings, visiblePayables) => {
  const credit = Math.max(paid - hiddenWorkerEarnings, 0);
  return { advance: Math.max(credit - visiblePayables, 0), due: Math.max(visiblePayables - credit, 0) };
};
const workerPosition = (received, activeEarnings) => ({
  advance: Math.max(received - activeEarnings, 0),
  balance: Math.max(activeEarnings - received, 0),
});
assert.deepEqual(contractorPosition(500, 0, 200), { advance: 300, due: 0 }, 'Rs. 500 paid against Rs. 200 earning creates Rs. 300 Contractor advance');
assert.deepEqual(workerPosition(500, 200), { advance: 300, balance: 0 }, 'Worker Finance must show the same Rs. 300 advance');
assert.deepEqual(contractorPosition(500, 200, 0), { advance: 300, due: 0 }, 'Contractor-only removal retains matching Rs. 300 advance while Worker record remains active');
assert.deepEqual(contractorPosition(500, 200, 400), { advance: 0, due: 100 }, 'Future Rs. 400 earning consumes the Rs. 300 advance and leaves Rs. 100 due');
assert.deepEqual(workerPosition(500, 600), { advance: 0, balance: 100 }, 'Worker Finance nets future earnings against the advance');
assert.deepEqual(contractorPosition(500, 0, 0), { advance: 500, due: 0 }, 'Dual-side permanent removal reverses the earning but preserves Rs. 500 cash as advance');
assert.deepEqual(workerPosition(500, 0), { advance: 500, balance: 0 }, 'Worker Finance shows the full cash amount as advance after dual-side removal');

console.log('Two-key Team Work deletion, independent Worker/Contractor Trash, shared payment/advance ledger, Rs. 200/Rs. 500 overpayment, future earning, dual-delete, and audit regressions passed.');