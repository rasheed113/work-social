import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const navigation = readFileSync('src/features/worker/components/WorkerNavigation.tsx', 'utf8');
const styles = readFileSync('src/features/worker/worker-workhouse-audit.css', 'utf8');
const home = readFileSync('src/features/worker/components/WorkerHome.tsx', 'utf8');
const entryList = readFileSync('src/features/worker/components/WorkerWorkEntryList.tsx', 'utf8');

assert.match(navigation, /worker-workhouse-audit\.css/, 'Work House audit stylesheet must be loaded with Worker navigation');
assert.ok(navigation.includes("nav.wn-bottom-nav:not([aria-label='Worker navigation'])"), 'Legacy dark navigation overrides must exclude Work House');
assert.match(styles, /grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/, 'Mobile Work House actions must use two equal columns');
assert.match(styles, /background:\s*#FFFFFF\s*!important/, 'Worker bottom navigation must use the approved light surface');
assert.match(styles, /#2563EB/, 'Work House must retain the approved blue accent');
assert.match(styles, /worker-summary__card--week/, 'Summary card responsive layout must be covered');
assert.match(styles, /worker-entry-list__team-meta/, 'Personal and Team history metadata must be covered');
assert.match(styles, /new-work-entry-title/, 'New Work Entry dialog must be viewport constrained');
assert.match(styles, /work-entry-details-title/, 'Work Entry details dialog must be viewport constrained');
assert.doesNotMatch(home, /Delete All \(Move to Trash\)/, 'Legacy Delete All button must stay removed');
assert.match(home, /selectedEntryIds/, 'Worker dashboard must support multi-select entries');
assert.match(home, /moveRecentToTrash/, 'Selected Worker entries must move to recoverable Trash');
assert.match(entryList, /onPointerDown/, 'Work entries must support long-press selection');
assert.match(entryList, /worker-entry-list__team-card/, 'Existing Team Work history grouping must remain present');

console.log('Work House UI audit regression checks passed.');

const financeApi = readFileSync('src/features/worker/api/finance.ts', 'utf8');
const workApi = readFileSync('src/features/worker/api/workEntries.ts', 'utf8');
assert.match(home, /countWorkerTrashRecords\(profileId\)/, 'Worker dashboard must load the combined Trash count for the current profile');
assert.match(home, /worker-home__trash-badge/, 'Worker dashboard must show a dedicated Trash count badge');
assert.match(home, /background:#DC2626/, 'Trash count badge must use the destructive red treatment');
assert.match(financeApi, /countWorkerTrashRecords/, 'Combined Trash count API must be available');
assert.match(financeApi, /source_payment_id.*deleted_at/s, 'Finance Trash count must include manually-created deleted Received and Advance records only');
assert.match(workApi, /work-social:worker-trash-changed/, 'Work Trash mutations must refresh the dashboard count');
assert.match(financeApi, /work-social:worker-trash-changed/, 'Finance Trash mutations must refresh the dashboard count');

const trashPage = readFileSync('src/features/worker/components/WorkerTrash.tsx', 'utf8');
const financeTrashMigration = readFileSync('supabase/migrations/20261217170000_permanently_delete_worker_finance_trash_rpc.sql', 'utf8');
assert.match(financeApi, /removeWorkerFinanceReceivedPermanently/, 'Finance Trash must support permanent deletion of a single record');
assert.match(financeApi, /emptyWorkerFinanceTrash/, 'Finance Trash must support permanent bulk emptying');
assert.match(financeApi, /rpc\('permanently_delete_worker_finance_trash'/, 'Permanent Finance deletion must use the scoped database RPC');
assert.match(financeTrashMigration, /SECURITY DEFINER/i, 'Finance Trash deletion RPC must enforce ownership inside the database');
assert.match(financeTrashMigration, /worker\.profile_id = \(SELECT auth\.uid\(\)\)/, 'Finance Trash deletion RPC must scope records to the authenticated owner');
assert.match(financeTrashMigration, /finance\.source_payment_id IS NULL[\s\S]*finance\.deleted_at IS NOT NULL/, 'Finance Trash deletion RPC must exclude linked payments and active Finance records');
assert.match(financeTrashMigration, /REVOKE ALL ON FUNCTION[\s\S]*FROM PUBLIC, anon, authenticated/i, 'Finance Trash deletion RPC must not be executable by public or anon');
assert.match(financeTrashMigration, /GRANT EXECUTE ON FUNCTION[\s\S]*TO authenticated/i, 'Only authenticated users may execute the scoped Finance Trash RPC');
assert.match(trashPage, /Remove permanently/, 'Finance Trash rows must expose permanent removal');
assert.match(trashPage, /Empty All Trash/, 'The Empty Trash action must cover Work and Finance records');
assert.match(trashPage, /emptyWorkerFinanceTrash\(workerSession\.profileId\)/, 'Empty All Trash must permanently clear Finance Trash too');
