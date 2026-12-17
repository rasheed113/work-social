import { supabase } from '../../../lib/supabase/client';
import { getWorkerProfile } from './workerProfile';
import { listWorkerWorkEntries, type WorkHistoryCursor, type WorkHistoryPeriod, type WorkHistoryPeriodBounds } from './workEntries';
import { canonicalizeWorkDecimal } from '../logic/workEntryCalculations';
import type { FinanceReceivedRecord, FinanceReceivedType, WorkerFinanceSummary } from '../types/finance';
import type { WorkEntry } from '../types/workEntry';

const RECEIVED_COLUMNS = 'id, worker_profile_id, entry_type, amount, received_at, created_at, deleted_at';
type ReceivedRow = Omit<FinanceReceivedRecord, 'amount'> & { amount: string | number };
function normalizeReceived(row: ReceivedRow): FinanceReceivedRecord { return { ...row, amount: canonicalizeWorkDecimal(String(row.amount)) }; }
async function resolveWorkerProfileId(profileId: string) { const workerResult = await getWorkerProfile(profileId); if (workerResult.error) return { data: null, error: workerResult.error }; const workerProfileId = workerResult.data?.id; return workerProfileId ? { data: workerProfileId, error: null } : { data: null, error: new Error('Set up Work Identity before using Finance.') }; }
function scaled(value: string) { const [whole, fraction = ''] = canonicalizeWorkDecimal(value).split('.'); return BigInt(whole || '0') * 10000n + BigInt((fraction + '0000').slice(0, 4)); }
function formatScaled(value: bigint) { const whole = value / 10000n; const fraction = (value % 10000n).toString().padStart(4, '0').replace(/0+$/, ''); return fraction ? `${whole}.${fraction}` : whole.toString(); }
function balances(totalEarnings: string, received: string): WorkerFinanceSummary { const delta = scaled(totalEarnings) - scaled(received); const currentBalance = formatScaled(delta > 0n ? delta : 0n); const advance = formatScaled(delta < 0n ? -delta : 0n); return { total_earnings: canonicalizeWorkDecimal(totalEarnings), received: canonicalizeWorkDecimal(received), remaining: currentBalance, current_balance: currentBalance, advance }; }

export async function listWorkerFinanceEarnings(period: WorkHistoryPeriod = 'lifetime', limit = 100, cursor: WorkHistoryCursor | null = null, bounds: WorkHistoryPeriodBounds | null = null): Promise<{ data: WorkEntry[]; count: number; error: Error | null }> {
  if (period !== 'lifetime' || cursor || bounds) return listWorkerWorkEntries(limit, cursor, period, bounds);
  const entries: WorkEntry[] = []; let nextCursor: WorkHistoryCursor | null = null;
  for (;;) { const result = await listWorkerWorkEntries(limit, nextCursor, 'lifetime'); if (result.error) return { data: [], count: 0, error: result.error }; entries.push(...result.data); if (result.data.length < limit) break; const last = result.data[result.data.length - 1]; nextCursor = { occurred_at: last.occurred_at, id: last.id }; }
  return { data: entries, count: entries.length, error: null };
}

export async function getWorkerFinanceSummary(profileId?: string): Promise<{ data: WorkerFinanceSummary | null; error: Error | null }> {
  const workerResult = profileId ? await resolveWorkerProfileId(profileId) : { data: null, error: null };
  if (workerResult.error) return { data: null, error: workerResult.error };
  const receivedQuery = supabase.from('worker_finance_received').select('amount').is('deleted_at', null);
  const personalReceivedQuery = receivedQuery.is('source_payment_id', null);
  const scopedReceivedQuery = workerResult.data ? personalReceivedQuery.eq('worker_profile_id', workerResult.data) : personalReceivedQuery;
  const [summaryResult, receivedResult] = await Promise.all([supabase.rpc('get_worker_finance_summary'), scopedReceivedQuery.returns<{ amount: string | number }[]>()]);
  if (summaryResult.error) return { data: null, error: summaryResult.error };
  if (receivedResult.error) return { data: null, error: receivedResult.error };
  const row = Array.isArray(summaryResult.data) ? summaryResult.data[0] : summaryResult.data;
  const totalEarnings = canonicalizeWorkDecimal(String(row?.total_earnings ?? 0));
  const received = (receivedResult.data ?? []).reduce((sum, item) => sum + scaled(String(item.amount)), 0n);
  return { data: balances(totalEarnings, formatScaled(received)), error: null };
}

export type FinanceHistoryFilter = 'all' | 'earnings' | 'payments' | 'advances' | 'received';
export interface FinanceReceivedCursor { received_at: string; id: string; }
export interface FinanceHistoryCursors { earnings: WorkHistoryCursor | null; received: FinanceReceivedCursor | null; }
export interface FinanceHistoryBatch { earnings: WorkEntry[]; received: FinanceReceivedRecord[]; nextCursors: FinanceHistoryCursors; hasMore: { earnings: boolean; received: boolean }; }

export async function listWorkerFinanceHistoryBatch(profileId: string, filter: FinanceHistoryFilter, limit: number, cursors: FinanceHistoryCursors): Promise<{ data: FinanceHistoryBatch | null; error: Error | null }> {
  const workerResult = await resolveWorkerProfileId(profileId); if (workerResult.error || !workerResult.data) return { data: null, error: workerResult.error ?? new Error('Worker Identity is unavailable.') };
  const includeEarnings = filter === 'all' || filter === 'earnings'; const includeReceived = filter === 'all' || filter === 'payments' || filter === 'advances' || filter === 'received';
  const earningsPromise = includeEarnings ? listWorkerWorkEntries(limit, cursors.earnings, 'lifetime') : Promise.resolve({ data: [] as WorkEntry[], count: 0, error: null });
  let receivedQuery = supabase.from('worker_finance_received').select(RECEIVED_COLUMNS, { count: 'exact' }).eq('worker_profile_id', workerResult.data).is('deleted_at', null).is('source_payment_id', null).order('received_at', { ascending: false }).order('id', { ascending: false }).limit(limit);
  if (filter === 'payments' || filter === 'advances') receivedQuery = receivedQuery.eq('entry_type', filter === 'payments' ? 'payment' : 'advance');
  if (cursors.received) receivedQuery = receivedQuery.or(`received_at.lt.${cursors.received.received_at},and(received_at.eq.${cursors.received.received_at},id.lt.${cursors.received.id})`);
  const receivedPromise = includeReceived ? receivedQuery.returns<ReceivedRow[]>() : Promise.resolve({ data: [] as ReceivedRow[], count: 0, error: null });
  const [earningsResult, receivedResult] = await Promise.all([earningsPromise, receivedPromise]); const firstError = earningsResult.error ?? receivedResult.error; if (firstError) return { data: null, error: firstError };
  const earnings = earningsResult.data; const received = receivedResult.data?.map(normalizeReceived) ?? [];
  return { data: { earnings, received, nextCursors: { earnings: earnings.length ? { occurred_at: earnings[earnings.length - 1].occurred_at, id: earnings[earnings.length - 1].id } : cursors.earnings, received: received.length ? { received_at: received[received.length - 1].received_at, id: received[received.length - 1].id } : cursors.received }, hasMore: { earnings: earningsResult.count > earnings.length, received: (receivedResult.count ?? 0) > received.length } }, error: null };
}

export async function listWorkerFinanceReceived(profileId: string) { const workerResult = await resolveWorkerProfileId(profileId); if (workerResult.error || !workerResult.data) return { data: [], error: workerResult.error ?? new Error('Worker Identity is unavailable.') }; const result = await supabase.from('worker_finance_received').select(RECEIVED_COLUMNS).eq('worker_profile_id', workerResult.data).is('deleted_at', null).is('source_payment_id', null).order('received_at', { ascending: false }).order('id', { ascending: false }).returns<ReceivedRow[]>(); return { data: result.data?.map(normalizeReceived) ?? [], error: result.error }; }
export async function createWorkerFinanceReceived(profileId: string, entryType: FinanceReceivedType, amount: string) { const workerResult = await resolveWorkerProfileId(profileId); if (workerResult.error || !workerResult.data) return { data: null, error: workerResult.error ?? new Error('Worker Identity is unavailable.') }; const result = await supabase.from('worker_finance_received').insert({ worker_profile_id: workerResult.data, entry_type: entryType, amount: canonicalizeWorkDecimal(amount) }).select(RECEIVED_COLUMNS).single<ReceivedRow>(); return { data: result.data ? normalizeReceived(result.data) : null, error: result.error }; }
export async function updateWorkerFinanceReceived(profileId: string, id: string, entryType: FinanceReceivedType, amount: string) { const workerResult = await resolveWorkerProfileId(profileId); if (workerResult.error || !workerResult.data) return { data: null, error: workerResult.error ?? new Error('Worker Identity is unavailable.') }; const result = await supabase.from('worker_finance_received').update({ entry_type: entryType, amount: canonicalizeWorkDecimal(amount) }).eq('id', id).eq('worker_profile_id', workerResult.data).is('deleted_at', null).select(RECEIVED_COLUMNS).single<ReceivedRow>(); return { data: result.data ? normalizeReceived(result.data) : null, error: result.error }; }
export async function softDeleteWorkerFinanceReceived(profileId: string, id: string) { const workerResult = await resolveWorkerProfileId(profileId); if (workerResult.error || !workerResult.data) return { data: null, error: workerResult.error ?? new Error('Worker Identity is unavailable.') }; const result = await supabase.from('worker_finance_received').update({ deleted_at: new Date().toISOString() }).eq('id', id).eq('worker_profile_id', workerResult.data).is('deleted_at', null).select(RECEIVED_COLUMNS).single<ReceivedRow>(); if (!result.error && typeof window !== 'undefined') window.dispatchEvent(new Event('work-social:worker-trash-changed')); return { data: result.data ? normalizeReceived(result.data) : null, error: result.error }; }
export async function restoreWorkerFinanceReceived(profileId: string, id: string) { const workerResult = await resolveWorkerProfileId(profileId); if (workerResult.error || !workerResult.data) return { data: null, error: workerResult.error ?? new Error('Worker Identity is unavailable.') }; const result = await supabase.from('worker_finance_received').update({ deleted_at: null }).eq('id', id).eq('worker_profile_id', workerResult.data).not('deleted_at', 'is', null).select(RECEIVED_COLUMNS).single<ReceivedRow>(); if (!result.error && typeof window !== 'undefined') window.dispatchEvent(new Event('work-social:worker-trash-changed')); return { data: result.data ? normalizeReceived(result.data) : null, error: result.error }; }

/** Finance Trash contains only this worker's manually-created payment/advance ledger rows. */
export async function listWorkerFinanceTrash(profileId: string) {
  const workerResult = await resolveWorkerProfileId(profileId);
  if (workerResult.error || !workerResult.data) return { data: [] as FinanceReceivedRecord[], error: workerResult.error ?? new Error('Worker Identity is unavailable.') };
  const result = await supabase.from('worker_finance_received').select(RECEIVED_COLUMNS).eq('worker_profile_id', workerResult.data).is('source_payment_id', null).not('deleted_at', 'is', null).order('deleted_at', { ascending: false }).order('id', { ascending: false }).returns<ReceivedRow[]>();
  return { data: result.data?.map(normalizeReceived) ?? [], error: result.error };
}


/** Exact combined count for the signed-in worker's recoverable Personal Work and Finance Trash. */
export async function countWorkerTrashRecords(profileId: string): Promise<{ count: number; error: Error | null }> {
  const workerResult = await resolveWorkerProfileId(profileId);
  if (workerResult.error || !workerResult.data) return { count: 0, error: workerResult.error ?? new Error('Worker Identity is unavailable.') };
  const workerProfileId = workerResult.data;
  const [workResult, financeResult] = await Promise.all([
    supabase.from('work_entries').select('id', { count: 'exact', head: true }).eq('worker_profile_id', workerProfileId).eq('work_context', 'my_work').eq('lifecycle_state', 'trashed'),
    supabase.from('worker_finance_received').select('id', { count: 'exact', head: true }).eq('worker_profile_id', workerProfileId).is('source_payment_id', null).not('deleted_at', 'is', null),
  ]);
  const error = workResult.error ?? financeResult.error;
  return { count: (workResult.count ?? 0) + (financeResult.count ?? 0), error };
}


/** Permanently delete one manually-created Finance Trash record owned by this worker. */
export async function removeWorkerFinanceReceivedPermanently(profileId: string, id: string) {
  const workerResult = await resolveWorkerProfileId(profileId);
  if (workerResult.error || !workerResult.data) return { data: null, error: workerResult.error ?? new Error('Worker Identity is unavailable.') };
  const result = await supabase.from('worker_finance_received')
    .delete()
    .eq('id', id)
    .eq('worker_profile_id', workerResult.data)
    .is('source_payment_id', null)
    .not('deleted_at', 'is', null)
    .select('id')
    .maybeSingle<{ id: string }>();
  if (!result.error && !result.data) return { data: null, error: new Error('Finance record was not found in Trash or is no longer removable.') };
  if (!result.error && typeof window !== 'undefined') window.dispatchEvent(new Event('work-social:worker-trash-changed'));
  return { data: result.data, error: result.error };
}

/** Permanently empty only this worker's manually-created Finance Trash records. */
export async function emptyWorkerFinanceTrash(profileId: string) {
  const workerResult = await resolveWorkerProfileId(profileId);
  if (workerResult.error || !workerResult.data) return { data: null, error: workerResult.error ?? new Error('Worker Identity is unavailable.') };
  const result = await supabase.from('worker_finance_received')
    .delete()
    .eq('worker_profile_id', workerResult.data)
    .is('source_payment_id', null)
    .not('deleted_at', 'is', null)
    .select('id');
  if (!result.error && typeof window !== 'undefined') window.dispatchEvent(new Event('work-social:worker-trash-changed'));
  return { data: result.data, error: result.error };
}
