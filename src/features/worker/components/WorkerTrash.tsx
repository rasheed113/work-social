import { useCallback, useEffect, useState } from 'react';
import { emptyWorkerWorkTrash, getWorkerWorkEntryVersions, listWorkerTrash, removeWorkerWorkEntryPermanently, restoreWorkerWorkEntry } from '../api/workEntries';
import { emptyWorkerFinanceTrash, listWorkerFinanceTrash, removeWorkerFinanceReceivedPermanently, restoreWorkerFinanceReceived } from '../api/finance';
import type { FinanceReceivedRecord } from '../types/finance';
import { useCurrentWorkerProfileId } from '../hooks/useCurrentWorkerProfileId';
import type { WorkEntry, WorkEntryVersion } from '../types/workEntry';
import { formatWorkDecimal } from '../logic/workEntryCalculations';
import { formatWorkEntrySizes } from '../logic/workEntrySizes';
import { navigate } from '../../../app/Router';
import { useOverlayBack } from '../../../app/navigationHistory';
import './WorkerTrash.css';

const cardStyle = { padding: 18, border: '1px solid rgba(99,102,241,.14)', borderRadius: 18, background: 'rgba(255,255,255,.94)', boxShadow: '0 10px 28px rgba(15,23,42,.07)' };

function formatDate(value: string) { return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); }

export function WorkerTrash() {
  const [entries, setEntries] = useState<WorkEntry[]>([]);
  const [financeEntries, setFinanceEntries] = useState<FinanceReceivedRecord[]>([]);
  const workerSession = useCurrentWorkerProfileId();
  const [versions, setVersions] = useState<Record<string, WorkEntryVersion[]>>({});
  const [expanded, setExpanded] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [emptying, setEmptying] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [confirmRemoveFinanceId, setConfirmRemoveFinanceId] = useState<string | null>(null);
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useOverlayBack(confirmEmpty, () => { if (emptying) return false; setConfirmEmpty(false); return true; });
  useOverlayBack(Boolean(confirmRemoveId), () => { if (busyId) return false; setConfirmRemoveId(null); return true; });
  useOverlayBack(Boolean(confirmRemoveFinanceId), () => { if (busyId) return false; setConfirmRemoveFinanceId(null); return true; });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [result, financeResult] = await Promise.all([listWorkerTrash(), workerSession.profileId ? listWorkerFinanceTrash(workerSession.profileId) : Promise.resolve({ data: [] as FinanceReceivedRecord[], error: null })]);
    if (result.error || financeResult.error) setError((result.error ?? financeResult.error)?.message ?? 'Unable to load Trash.');
    else { setEntries(result.data); setFinanceEntries(financeResult.data); }
    setLoading(false);
  }, [workerSession.profileId]);

  useEffect(() => { void load(); }, [load]);

  const restore = async (entryId: string) => {
    setBusyId(entryId);
    setError(null);
    const result = await restoreWorkerWorkEntry(entryId);
    if (result.error) setError(result.error.message); else {
      setNotice('Restored to Active Work.');
      await load();
    }
    setBusyId(null);
  };


  const restoreFinance = async (recordId: string) => {
    if (!workerSession.profileId) return;
    setBusyId(recordId);
    setError(null);
    const result = await restoreWorkerFinanceReceived(workerSession.profileId, recordId);
    if (result.error) setError(result.error.message);
    else { setNotice('Finance record restored to active Finance.'); await load(); }
    setBusyId(null);
  };

  const removePermanently = async (entryId: string) => {
    setBusyId(entryId);
    setError(null);
    const result = await removeWorkerWorkEntryPermanently(entryId);
    if (result.error) setError(result.error.message); else {
      setNotice('Removed permanently. Immutable audit history was retained.');
      setConfirmRemoveId(null);
      setExpanded(null);
      await load();
    }
    setBusyId(null);
  };

  const emptyTrash = async () => {
    if (emptying) return;
    setEmptying(true);
    setError(null);
    const [workResult, financeResult] = await Promise.all([
      emptyWorkerWorkTrash(),
      workerSession.profileId ? emptyWorkerFinanceTrash(workerSession.profileId) : Promise.resolve({ data: null, error: null }),
    ]);
    if (workResult.error || financeResult.error) {
      const failureMessage = [workResult.error?.message, financeResult.error?.message].filter(Boolean).join(' | ');
      await load();
      setError('Some Trash records could not be removed. The list has been refreshed; check which records remain. ' + failureMessage);
    } else {
      setNotice('All Work and Finance Trash records were permanently removed. Work audit history was retained.');
      setConfirmEmpty(false);
      setExpanded(null);
      setConfirmRemoveFinanceId(null);
      await load();
    }
    setEmptying(false);
  };

  const removeFinancePermanently = async (recordId: string) => {
    if (!workerSession.profileId || busyId) return;
    setBusyId(recordId);
    setError(null);
    const result = await removeWorkerFinanceReceivedPermanently(workerSession.profileId, recordId);
    if (result.error) setError(result.error.message);
    else {
      setNotice('Finance record permanently removed.');
      setConfirmRemoveFinanceId(null);
      await load();
    }
    setBusyId(null);
  };

  const toggleHistory = async (entryId: string) => {
    if (expanded === entryId) { setExpanded(null); return; }
    setExpanded(entryId);
    if (versions[entryId]) return;
    const result = await getWorkerWorkEntryVersions(entryId);
    if (result.error) setError(result.error.message); else setVersions((current) => ({ ...current, [entryId]: result.data }));
  };

  return (
    <main className="worker-trash-page" style={{ width: '100%', maxWidth: 900, margin: '0 auto', padding: '20px 14px 112px', boxSizing: 'border-box' }}>
      <header className="worker-trash-hero">
        <div className="worker-trash-hero-copy">
          <span className="worker-trash-eyebrow">WORK HOUSE / RECORDS</span>
          <h1>Trash</h1>
          <p>Removed entries stay safe here. Restore them anytime, or permanently clear records you no longer need.</p>
        </div>
        <div className="worker-trash-hero-side">
          <div className="worker-trash-total-card" aria-live="polite">
            <span className="worker-trash-total-label">TOTAL ENTRIES</span>
            <strong>{entries.length + financeEntries.length}</strong>
            <span>{entries.length + financeEntries.length === 1 ? 'item in Trash' : 'items in Trash'}</span>
          </div>
          <button className="worker-trash-back" type="button" onClick={() => navigate('/work')}>← Back to Work</button>
        </div>
      </header>

      {notice && <p role="status" style={{ ...cardStyle, margin: '0 0 14px', color: '#166534', background: '#f0fdf4' }}>{notice}</p>}
      {error && <p role="alert" style={{ ...cardStyle, margin: '0 0 14px', color: '#b91c1c' }}>{error}</p>}

      {(entries.length + financeEntries.length) > 0 && <section className="worker-trash-empty-action" aria-labelledby="worker-trash-empty-title">
        <div className="worker-trash-empty-heading">
          <span className="worker-trash-empty-icon" aria-hidden="true">⌫</span>
          <div className="worker-trash-empty-title-copy">
            <span className="worker-trash-empty-kicker">DESTRUCTIVE</span>
            <h2 id="worker-trash-empty-title">Empty Trash</h2>
            <p>Permanently remove all {entries.length} Work Entries and {financeEntries.length} Finance records. This action cannot be undone.</p>
          </div>
        </div>
        <div className="worker-trash-empty-meta">
          <div className="worker-trash-empty-count">
            <strong>{String(entries.length + financeEntries.length).padStart(2, '0')}</strong>
            <span>Total records</span>
          </div>
          <div className="worker-trash-audit-note"><span aria-hidden="true">✓</span> Work audit history retained</div>
        </div>
        <button className="worker-trash-empty-button" type="button" onClick={() => setConfirmEmpty(true)}>Empty All Trash</button>
      </section>}
      {confirmEmpty && <div className="worker-trash-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !emptying) setConfirmEmpty(false); }}>
        <section className="worker-trash-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="worker-trash-confirm-title" aria-describedby="worker-trash-confirm-description">
          <div className="worker-trash-confirm-icon" aria-hidden="true">!</div>
          <span className="worker-trash-empty-kicker">PERMANENT ACTION</span>
          <h2 id="worker-trash-confirm-title">Empty All Trash?</h2>
          <p id="worker-trash-confirm-description">You are about to permanently remove {entries.length} Work Entries and {financeEntries.length} Finance records. This cannot be undone.</p>
          <div className="worker-trash-confirm-summary">
            <strong>{String(entries.length + financeEntries.length).padStart(2, '0')}</strong>
            <span>Total records</span>
            <small>Work audit history will be retained. Active Finance records are not affected.</small>
          </div>
          <div className="worker-trash-confirm-actions">
            <button type="button" onClick={() => setConfirmEmpty(false)} disabled={emptying}>Cancel</button>
            <button type="button" className="ws-destructive-action" onClick={() => void emptyTrash()} disabled={emptying}>{emptying ? 'Emptying…' : 'Empty All Trash'}</button>
          </div>
        </section>
      </div>}

      {loading ? <section style={cardStyle}><p style={{ margin: 0, color: '#64748b' }}>Loading Trash…</p></section> : !entries.length ? <section className="worker-trash-empty-state" style={cardStyle}><span className="worker-trash-empty-state-icon" aria-hidden="true">🗑️</span><div className="worker-trash-empty-state-copy"><h2 style={{ margin: 0 }}>Work Entry Trash is empty</h2><p style={{ margin: '7px 0 0' }}>Deleted Personal Work entries will appear here and can be restored.</p></div></section> : <div style={{ display: 'grid', gap: 12 }}>
        {entries.map((entry) => <article key={entry.id} className="worker-trash-entry-card" style={cardStyle}>
          <div className="worker-trash-entry-heading" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}><div className="worker-trash-entry-copy" style={{ minWidth: 0 }}><h2 className="worker-trash-entry-title" style={{ margin: 0, fontSize: 16, overflow: 'visible', textOverflow: 'clip' }}>{entry.item_name}</h2><p className="worker-trash-entry-meta" style={{ margin: '5px 0 0', color: '#64748b', fontSize: 12 }}>{formatDate(entry.occurred_at)} · {formatWorkEntrySizes(entry.size)} · {entry.quantity} × {formatWorkDecimal(entry.rate)} = {formatWorkDecimal(entry.total)}</p></div><span className="worker-trash-status" style={{ flex: '0 0 auto', padding: '5px 9px', borderRadius: 999, background: '#fef3c7', color: '#92400e', fontSize: 11, fontWeight: 900 }}>TRASHED</span></div>
          <div className="worker-trash-actions" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginTop: 13 }}><button type="button" onClick={() => void restore(entry.id)} disabled={busyId === entry.id} style={{ minHeight: 42, borderRadius: 11, fontWeight: 800 }}>{busyId === entry.id ? 'Working…' : 'Restore'}</button><button type="button" className="ws-destructive-action" onClick={() => setConfirmRemoveId(entry.id)} disabled={busyId === entry.id} style={{ minHeight: 42, borderRadius: 11, fontWeight: 800 }}>Remove permanently</button><button type="button" onClick={() => void toggleHistory(entry.id)} style={{ minHeight: 42, borderRadius: 11, fontWeight: 800 }}>{expanded === entry.id ? 'Hide history' : 'History'}</button></div>
          {confirmRemoveId === entry.id && <div role="alertdialog" aria-modal="true" aria-labelledby={`remove-${entry.id}`} style={{ marginTop: 12, padding: 13, borderRadius: 13, background: '#fef2f2', border: '1px solid #fecaca' }}><strong id={`remove-${entry.id}`}>Remove permanently?</strong><p style={{ margin: '6px 0 12px', color: '#7f1d1d', fontSize: 12 }}>This cannot be undone. The canonical Work Entry will be removed while immutable audit history is retained.</p><div className="worker-trash-confirm-actions" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}><button type="button" onClick={() => setConfirmRemoveId(null)} disabled={busyId === entry.id} style={{ minHeight: 42, borderRadius: 11 }}>Cancel</button><button type="button" className="ws-destructive-action" onClick={() => void removePermanently(entry.id)} disabled={busyId === entry.id} style={{ minHeight: 42, borderRadius: 11, fontWeight: 900 }}>{busyId === entry.id ? 'Removing…' : 'Remove permanently'}</button></div></div>}
          {expanded === entry.id && <section style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #e2e8f0' }}><h3 style={{ margin: 0, fontSize: 14 }}>Audit History</h3>{versions[entry.id]?.length ? <div className="worker-trash-history-list" style={{ display: 'grid', gap: 7, marginTop: 8 }}>{versions[entry.id].map((version) => <div key={version.id} style={{ padding: 9, borderRadius: 10, background: '#f8fafc', fontSize: 12 }}><strong>Revision {version.revision_no}</strong> · Size: {formatWorkEntrySizes(version.size)} · {version.quantity} × {formatWorkDecimal(version.rate)} = {formatWorkDecimal(version.total)} · {formatDate(version.recorded_at)}</div>)}</div> : <p style={{ color: '#64748b', fontSize: 12 }}>No revision history is available.</p>}</section>}
        </article>)}
      </div>}

      <section aria-labelledby="worker-finance-trash-heading" style={{ marginTop: 22 }}>
        <div style={{ ...cardStyle, marginBottom: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div><h2 id="worker-finance-trash-heading" style={{ margin: 0, fontSize: 18 }}>Finance Trash</h2><p style={{ margin: '5px 0 0', color: '#64748b', fontSize: 12 }}>Deleted Received and Advance records. Restore returns them to active Finance.</p></div>
          <strong style={{ color: '#1d4ed8' }}>{financeEntries.length}</strong>
        </div>
        {financeEntries.length === 0 ? <section style={cardStyle}><p style={{ margin: 0, color: '#64748b' }}>No deleted Finance records.</p></section> : <div style={{ display: 'grid', gap: 9 }}>
          {financeEntries.map((record) => <article key={record.id} className="worker-trash-entry-card" style={cardStyle}>
            <div className="worker-trash-entry-heading" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div><strong style={{ color: '#111827' }}>{record.entry_type === 'advance' ? 'Advance' : 'Received Payment'}</strong><div style={{ marginTop: 4, color: '#475569', fontSize: 12 }}>PKR {formatWorkDecimal(record.amount)} · {formatDate(record.received_at)}</div></div>
              <span style={{ padding: '5px 9px', borderRadius: 999, background: '#dbeafe', color: '#1d4ed8', fontSize: 11, fontWeight: 900 }}>FINANCE</span>
            </div>
            <div className="worker-trash-actions" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12 }}>
              <button type="button" onClick={() => void restoreFinance(record.id)} disabled={busyId === record.id} style={{ minHeight: 40, borderRadius: 10, fontWeight: 800 }}>{busyId === record.id ? 'Working…' : 'Restore to Finance'}</button>
              <button type="button" className="ws-destructive-action" onClick={() => setConfirmRemoveFinanceId(record.id)} disabled={busyId === record.id} style={{ minHeight: 40, borderRadius: 10, fontWeight: 800 }}>Remove permanently</button>
            </div>
            {confirmRemoveFinanceId === record.id && <div role="alertdialog" aria-modal="true" aria-labelledby={'remove-finance-' + record.id} style={{ marginTop: 12, padding: 13, borderRadius: 13, background: '#fef2f2', border: '1px solid #fecaca' }}>
              <strong id={'remove-finance-' + record.id}>Remove Finance record permanently?</strong>
              <p style={{ margin: '6px 0 12px', color: '#7f1d1d', fontSize: 12 }}>This {record.entry_type === 'advance' ? 'Advance' : 'Received Payment'} record will be permanently deleted and cannot be restored. Active Finance records will not be affected.</p>
              <div className="worker-trash-confirm-actions" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button type="button" onClick={() => setConfirmRemoveFinanceId(null)} disabled={busyId === record.id} style={{ minHeight: 42, borderRadius: 11 }}>Cancel</button>
                <button type="button" className="ws-destructive-action" onClick={() => void removeFinancePermanently(record.id)} disabled={busyId === record.id} style={{ minHeight: 42, borderRadius: 11, fontWeight: 900 }}>{busyId === record.id ? 'Removing…' : 'Remove permanently'}</button>
              </div>
            </div>}
          </article>)}
        </div>}
      </section>
    </main>
  );
}
