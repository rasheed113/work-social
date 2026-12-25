import { useEffect, useState } from 'react';
import { navigate } from '../../../app/Router';
import { useOverlayBack } from '../../../app/navigationHistory';
import { supabase } from '../../../lib/supabase/client';
import { formatContractorMoney } from '../logic/contractorEntryCalculations';

type TrashEntry = {
  id: string;
  item_name: string;
  size: string;
  pieces: number;
  rate_per_piece: number;
  commission_type: 'percentage' | 'per_piece' | null;
  commission_value: number | null;
  commission_mode: 'included' | 'separate' | null;
  commission_per_piece: number;
  actual_rate_per_piece: number;
  total: number;
  occurred_at: string;
  special_note: string | null;
  deleted_at: string;
};

const select = 'id,item_name,size,pieces,rate_per_piece,commission_type,commission_value,commission_mode,commission_per_piece,actual_rate_per_piece,total,occurred_at,special_note';

export function ContractorTrashPage({ profileId }: { profileId: string }) {
  const [rows, setRows] = useState<TrashEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState('');
  useOverlayBack(Boolean(confirmId), () => { setConfirmId(null); return true; });

  const load = async () => {
    setLoading(true);
    setError('');
    const [list, count] = await Promise.all([
      supabase.from('contractor_work_entry_trash')
        .select(`${select},deleted_at`)
        .eq('profile_id', profileId)
        .order('deleted_at', { ascending: false })
        .limit(100),
      supabase.from('contractor_work_entry_trash')
        .select('id', { count: 'exact', head: true })
        .eq('profile_id', profileId),
    ]);
    if (list.error) {
      setError(list.error.message);
      setRows([]);
      setTotal(0);
      setLoading(false);
      return;
    }
    setRows((list.data ?? []) as TrashEntry[]);
    setTotal(count.error ? (list.data ?? []).length : count.count ?? 0);
    if (count.error) setError(count.error.message);
    setLoading(false);
  };

  useEffect(() => { void load(); }, [profileId]);

  const restore = async (id: string) => {
    setBusyId(id);
    setError('');
    const result = await supabase.rpc('restore_contractor_work_entry_from_trash', { p_entry_id: id });
    setBusyId(null);
    if (result.error) { setError(result.error.message); return; }
    if (result.data !== true) { setError('This entry could not be restored. Refresh Trash and try again.'); return; }
    setConfirmId(null);
    await load();
  };

  const permanentlyDelete = async (id: string) => {
    setBusyId(id);
    setError('');
    const result = await supabase.rpc('permanently_delete_contractor_work_entry_from_trash', { p_entry_id: id });
    setBusyId(null);
    if (result.error) { setError(result.error.message); return; }
    if (result.data !== true) { setError('This entry was not found in Contractor Trash. Refresh and try again.'); return; }
    setConfirmId(null);
    await load();
  };

  return <main className="contractor-trash-page">
    <style>{`
      .contractor-trash-page{width:100%;max-width:820px;min-height:100dvh;margin:0 auto;padding:16px 12px 104px;box-sizing:border-box;background:#fff;color:#111827;font-family:'Poppins',sans-serif}
      .contractor-trash-head{display:flex;align-items:center;gap:10px;margin-bottom:14px}
      .contractor-trash-back,.contractor-trash-action{min-height:42px;border:1px solid #E5E7EB;border-radius:10px;background:#fff;color:#1D4ED8;font:inherit;font-size:12px;font-weight:850;cursor:pointer}
      .contractor-trash-back{width:42px;font-size:21px}
      .contractor-trash-head h1{margin:2px 0;font-size:25px;line-height:1.15}
      .contractor-trash-head p{margin:2px 0 0;color:#64748B;font-size:11px}
      .contractor-trash-summary{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px;border:1px solid #DBEAFE;border-radius:12px;background:#EFF6FF;color:#1E40AF;font-size:12px;font-weight:750}
      .contractor-trash-summary strong{font-size:19px}
      .contractor-trash-action{padding:0 13px}
      .contractor-trash-list{display:grid;gap:9px;margin-top:12px}
      .contractor-trash-card{padding:13px;border:1px solid #DBEAFE;border-radius:13px;background:#fff;box-shadow:0 3px 10px rgba(37,99,235,.05)}
      .contractor-trash-card-top{display:flex;justify-content:space-between;gap:10px}
      .contractor-trash-card-top strong{color:#1D4ED8;white-space:nowrap}
      .contractor-trash-name{font-size:14px;font-weight:850;overflow-wrap:anywhere}
      .contractor-trash-meta{margin-top:5px;color:#64748B;font-size:11px;line-height:1.5}
      .contractor-trash-note{margin:8px 0 0;padding:8px;border-radius:8px;background:#F8FAFC;color:#475569;font-size:11px;overflow-wrap:anywhere}
      .contractor-trash-actions{display:flex;gap:8px;margin-top:10px}
      .contractor-trash-actions button{flex:1;min-height:42px;border:1px solid #BFDBFE;border-radius:9px;background:#EFF6FF;color:#1D4ED8;font:inherit;font-size:11px;font-weight:850}
      .contractor-trash-actions button.danger{border-color:#FECACA;background:#FEF2F2;color:#B91C1C}
      .contractor-trash-actions button:disabled{opacity:.55}
      .contractor-trash-error{margin-top:10px;padding:10px;border:1px solid #FECACA;border-radius:10px;background:#FEF2F2;color:#991B1B;font-size:12px;overflow-wrap:anywhere}
      .contractor-trash-empty{margin-top:12px;padding:28px 16px;border:1px dashed #BFDBFE;border-radius:13px;background:#F8FBFF;text-align:center}
      .contractor-trash-empty strong{display:block;margin-top:7px;font-size:15px}
      .contractor-trash-empty p{max-width:360px;margin:6px auto 0;color:#64748B;font-size:11px;line-height:1.5}
      .contractor-trash-confirm{position:fixed;inset:0;z-index:1500;display:grid;place-items:center;padding:14px;background:rgba(15,23,42,.42)}
      .contractor-trash-confirm section{width:min(420px,100%);padding:16px;border:1px solid #FECACA;border-radius:14px;background:#fff;box-shadow:0 18px 44px rgba(15,23,42,.2)}
      .contractor-trash-confirm h2{margin:0;font-size:16px}
      .contractor-trash-confirm p{color:#64748B;font-size:12px;line-height:1.5}
      .contractor-trash-confirm-actions{display:flex;gap:8px}
      .contractor-trash-confirm-actions button{flex:1;min-height:42px;border:1px solid #E5E7EB;border-radius:9px;background:#fff;font:inherit;font-size:12px;font-weight:850}
      .contractor-trash-confirm-actions button.danger{border-color:#DC2626;background:#DC2626;color:#fff}
      @media(max-width:380px){.contractor-trash-actions{flex-direction:column}.contractor-trash-card-top{flex-direction:column;gap:3px}}
    `}</style>
    <header className="contractor-trash-head">
      <button className="contractor-trash-back" type="button" aria-label="Back to Contractor Overview" onClick={() => navigate('/work/contractor?view=overview')}>‹</button>
      <div><div style={{color:'#2563EB',fontSize:9,fontWeight:950,letterSpacing:'.14em'}}>CONTRACTOR WORKSPACE</div><h1>Contractor Trash</h1><p>Deleted contractor work entries and their recovery actions.</p></div>
    </header>
    <div className="contractor-trash-summary"><span><strong>{total}</strong> {total === 1 ? 'entry' : 'entries'} in Trash</span><button className="contractor-trash-action" type="button" disabled={loading || !!busyId} onClick={() => void load()}>↻ Refresh</button></div>
    {error && <div className="contractor-trash-error" role="alert">{error}</div>}
    {loading ? <div className="contractor-trash-empty" role="status">Loading deleted contractor entries…</div>
      : !rows.length ? <div className="contractor-trash-empty"><span aria-hidden="true">🗑️</span><strong>Trash is empty</strong><p>Deleted contractor work entries will appear here. You can restore an entry or permanently remove it.</p></div>
      : <div className="contractor-trash-list">{rows.map(row => <article className="contractor-trash-card" key={row.id}>
        <div className="contractor-trash-card-top"><div className="contractor-trash-name">{row.item_name}</div><strong>PKR {formatContractorMoney(row.total)}</strong></div>
        <div className="contractor-trash-meta">{formatContractorMoney(row.pieces)} pieces · Size {row.size || '—'} · PKR {formatContractorMoney(row.actual_rate_per_piece)}/piece</div>
        <div className="contractor-trash-meta">Deleted {new Intl.DateTimeFormat('en-PK',{timeZone:'Asia/Karachi',dateStyle:'medium',timeStyle:'short'}).format(new Date(row.deleted_at))}</div>
        {row.special_note && <p className="contractor-trash-note">{row.special_note}</p>}
        <div className="contractor-trash-actions"><button type="button" disabled={!!busyId} onClick={() => void restore(row.id)}>{busyId === row.id ? 'Restoring…' : '↶ Restore'}</button><button className="danger" type="button" disabled={!!busyId} onClick={() => setConfirmId(row.id)}>Remove permanently</button></div>
      </article>)}</div>}
    {total > rows.length && <p className="contractor-trash-meta">Showing the latest {rows.length} of {total} deleted entries.</p>}
    {confirmId && <div className="contractor-trash-confirm" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !busyId) setConfirmId(null); }}>
      <section role="alertdialog" aria-modal="true" aria-labelledby="contractor-trash-confirm-title"><h2 id="contractor-trash-confirm-title">Permanently remove this entry?</h2><p>This removes the selected deleted record from Contractor Trash. This action cannot be undone.</p><div className="contractor-trash-confirm-actions"><button type="button" disabled={!!busyId} onClick={() => setConfirmId(null)}>Cancel</button><button className="danger" type="button" disabled={!!busyId} onClick={() => void permanentlyDelete(confirmId)}>{busyId === confirmId ? 'Removing…' : 'Remove permanently'}</button></div></section>
    </div>}
  </main>;
}
