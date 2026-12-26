import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../../lib/supabase/client';
import { useOverlayBack } from '../../../app/navigationHistory';

type Worker={worker_profile_id:string;work_id:string|null;display_name:string|null;username:string|null;avatar_url:string|null};
type Summary={company_received:number|string;workers_paid:number|string;remaining:number|string;personal_contribution:number|string;workers_paid_count:number|string};
type LotFinanceSummary={total_lot_value:number|string;pending_lot_value:number|string;completed_lot_value:number|string;total_lots:number|string;pending_lots:number|string;completed_lots:number|string};
type LotHistory={id:string;total:number|string;occurred_at:string;company_work_status:'pending'|'completed';company_completed_at:string|null};
type EntryKind='company_received'|'worker_payment'|'legacy_worker_payment';
type History={id:string;entry_kind:EntryKind;worker_profile_id:string|null;worker_name:string|null;amount:number|string;occurred_at:string;note:string|null};
type TrashEntry=History&{deleted_at:string};
type HistoryView='all'|'received'|'paid';
type Props={teamId:number;teamName:string;onBack:()=>void;hideWorkerPaymentAction?:boolean};
const money=(v:number|string)=>'PKR '+Number(v||0).toLocaleString('en-PK',{maximumFractionDigits:2});
const dateText=(v:string)=>new Intl.DateTimeFormat('en-PK',{timeZone:'Asia/Karachi',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(v));
const localDateInput=(v:string)=>{const d=new Date(v),local=new Date(d.getTime()-d.getTimezoneOffset()*60000);return local.toISOString().slice(0,16)};
const entryLabel=(x:History)=>x.entry_kind==='company_received'?'Company received':`Paid to ${x.worker_name||'Worker'}`;

export function TeamPaymentDistributionPanel({teamId,teamName,onBack,hideWorkerPaymentAction=false}:Props){
 const [summary,setSummary]=useState<Summary|null>(null),[workers,setWorkers]=useState<Worker[]>([]),[history,setHistory]=useState<History[]>([]),[lotSummary,setLotSummary]=useState<LotFinanceSummary|null>(null),[lotSummaryError,setLotSummaryError]=useState('');
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(''),[historyUnavailable,setHistoryUnavailable]=useState(false),[workersUnavailable,setWorkersUnavailable]=useState(false),[message,setMessage]=useState('');
 const [receiptOpen,setReceiptOpen]=useState(false),[paymentOpen,setPaymentOpen]=useState(false),[balanceOpen,setBalanceOpen]=useState(false),[workerPickerOpen,setWorkerPickerOpen]=useState(false);
 const [historyView,setHistoryView]=useState<HistoryView|null>(null),[visibleCounts,setVisibleCounts]=useState<Record<HistoryView,number>>({all:5,received:5,paid:5});
 const [receiptAmount,setReceiptAmount]=useState(''),[receiptNote,setReceiptNote]=useState('');
 const [workerId,setWorkerId]=useState(''),[paymentAmount,setPaymentAmount]=useState(''),[paymentNote,setPaymentNote]=useState('');
 const [editItem,setEditItem]=useState<History|null>(null),[editAmount,setEditAmount]=useState(''),[editNote,setEditNote]=useState(''),[editDate,setEditDate]=useState('');
 const [deleteItem,setDeleteItem]=useState<History|null>(null);
 const [trashOpen,setTrashOpen]=useState(false),[trashEntries,setTrashEntries]=useState<TrashEntry[]>([]),[trashLoading,setTrashLoading]=useState(false),[trashDeleteItem,setTrashDeleteItem]=useState<TrashEntry|null>(null);
  const [lotHistoryOpen,setLotHistoryOpen]=useState(false),[lotHistory,setLotHistory]=useState<LotHistory[]>([]),[lotHistoryLoading,setLotHistoryLoading]=useState(false),[lotHistoryError,setLotHistoryError]=useState(''),[lotHistoryHasMore,setLotHistoryHasMore]=useState(false);
  useOverlayBack(lotHistoryOpen,()=>{setLotHistoryOpen(false);return true});

 const load=useCallback(async()=>{
  setLoading(true);setError('');
  const [s,w,h,lots]=await Promise.all([
   supabase.rpc('get_contractor_team_payment_distribution_summary',{p_team_id:teamId}),
   supabase.rpc('get_contractor_team_payment_distribution_workers',{p_team_id:teamId}),
   supabase.rpc('get_contractor_team_payment_distribution_history',{p_team_id:teamId}),
    supabase.rpc('get_contractor_team_company_lot_finance_summary',{p_team_id:teamId})
  ]);
  const errors:string[]=[];
  if(s.error){
   const msg=s.error.message||'Unable to load payment summary.';
   errors.push(msg.includes('schema cache')||msg.includes('get_contractor_team_payment_distribution_summary')
    ?'Payment Distribution database migration abhi apply nahi hui. Real totals tabhi load honge jab approved migration apply hogi.'
    :msg);
  }else if(s.data?.[0]){setSummary(s.data[0] as Summary);}
  else{errors.push('Team not found or access denied.');}
  setWorkersUnavailable(Boolean(w.error));
  if(w.error)errors.push('Team members load nahi ho sake.');else setWorkers((w.data||[]) as Worker[]);
  setHistoryUnavailable(Boolean(h.error));
  if(h.error)errors.push('Payment history load nahi ho saki.');else setHistory((h.data||[]) as History[]);
   if(lots.error){setLotSummary(null);setLotSummaryError(lots.error.message||'Company lot finance summary unavailable.');}else{setLotSummary((lots.data?.[0] as LotFinanceSummary)||null);setLotSummaryError('');}
  setError(errors.join(' '));setLoading(false);
 },[teamId]);
 useEffect(()=>{void load()},[load]);

 const filteredHistory=useMemo(()=>history.filter(x=>historyView==='received'?x.entry_kind==='company_received':historyView==='paid'?x.entry_kind!=='company_received':true),[history,historyView]);
 const overallHistory=history.slice(0,visibleCounts.all);
 const modalHistory=filteredHistory.slice(0,visibleCounts[historyView||'all']);
 const openHistory=(view:HistoryView)=>{setHistoryView(view);setMessage('')};
 const showMore=(view:HistoryView)=>setVisibleCounts(prev=>({...prev,[view]:prev[view]+(prev[view]===5?5:10)}));
  const openLotHistory=async()=>{
   setLotHistoryOpen(true);setLotHistoryLoading(true);setLotHistoryError('');
   const r=await supabase.rpc('get_contractor_team_company_lot_finance_history',{p_team_id:teamId,p_limit:6,p_offset:0});
   if(r.error){setLotHistory([]);setLotHistoryHasMore(false);setLotHistoryError(r.error.message||'Company lot history unavailable.');}
   else{const rows=(r.data||[]) as LotHistory[];setLotHistory(rows.slice(0,5));setLotHistoryHasMore(rows.length>5);}
   setLotHistoryLoading(false);
  };
  const loadMoreLotHistory=async()=>{
   if(lotHistoryLoading||!lotHistoryHasMore)return;setLotHistoryLoading(true);setLotHistoryError('');
   const r=await supabase.rpc('get_contractor_team_company_lot_finance_history',{p_team_id:teamId,p_limit:11,p_offset:lotHistory.length});
   if(r.error)setLotHistoryError(r.error.message||'More company lot history unavailable.');
   else{const rows=(r.data||[]) as LotHistory[];setLotHistory(v=>[...v,...rows.slice(0,10)]);setLotHistoryHasMore(rows.length>10);}
   setLotHistoryLoading(false);
  };

 const saveReceipt=async()=>{
  const n=Number(receiptAmount);if(!Number.isFinite(n)||n<=0){setMessage('Received amount zero se zyada hona chahiye.');return;}
  setSaving(true);setMessage('');
  const r=await supabase.rpc('record_contractor_team_company_receipt',{p_team_id:teamId,p_amount:n,p_received_at:new Date().toISOString(),p_note:receiptNote.trim()||null});
  setSaving(false);if(r.error){setMessage(r.error.message);return;}
  setReceiptAmount('');setReceiptNote('');setReceiptOpen(false);setMessage('Company received payment save ho gayi.');await load();
 };
 const savePayment=async()=>{
  const n=Number(paymentAmount);if(!workerId){setMessage('Pehle team member select karein.');return;}
  if(!Number.isFinite(n)||n<=0){setMessage('Payment amount zero se zyada hona chahiye.');return;}
  setSaving(true);setMessage('');
  const r=await supabase.rpc('record_contractor_team_payment_distribution',{p_team_id:teamId,p_worker_profile_id:workerId,p_amount:n,p_paid_at:new Date().toISOString(),p_note:paymentNote.trim()||null});
  setSaving(false);if(r.error){setMessage(r.error.message);return;}
  setPaymentAmount('');setPaymentNote('');setWorkerId('');setPaymentOpen(false);setMessage('Worker payment save aur Worker Finance ledger mein sync ho gayi.');await load();
 };
 const beginEdit=(item:History)=>{setEditItem(item);setEditAmount(String(item.amount));setEditNote(item.note||'');setEditDate(localDateInput(item.occurred_at));setMessage('')};
 const saveEdit=async()=>{
  if(!editItem)return;const n=Number(editAmount);if(!Number.isFinite(n)||n<=0){setMessage('Amount zero se zyada hona chahiye.');return;}
  setSaving(true);setMessage('');let r;
  const iso=editDate?new Date(editDate).toISOString():editItem.occurred_at;
  if(editItem.entry_kind==='company_received'){
   r=await supabase.rpc('update_contractor_team_company_receipt',{p_team_id:teamId,p_receipt_id:editItem.id,p_amount:n,p_received_at:iso,p_note:editNote.trim()||null});
  }else if(editItem.entry_kind==='worker_payment'){
   r=await supabase.rpc('update_contractor_team_payment_distribution',{p_team_id:teamId,p_distribution_id:editItem.id,p_amount:n,p_paid_at:iso,p_note:editNote.trim()||null});
  }else{
   r=await supabase.rpc('edit_contractor_team_worker_payment_by_team_id',{p_team_id:teamId,p_payment_id:editItem.id,p_amount:n,p_note:editNote.trim()||null});
  }
  setSaving(false);if(r.error){setMessage(r.error.message);return;}
  setEditItem(null);setMessage('Entry successfully update ho gayi.');await load();
 };
 const loadTrash=async()=>{setTrashLoading(true);const r=await supabase.rpc('get_contractor_team_payment_distribution_trash',{p_team_id:teamId});if(r.error){setMessage(r.error.message);setTrashEntries([]);}else setTrashEntries((r.data||[]) as TrashEntry[]);setTrashLoading(false);};
 const openTrash=()=>{setTrashOpen(true);setMessage('');void loadTrash();};
 const restoreTrash=async(item:TrashEntry)=>{setSaving(true);setMessage('');const r=await supabase.rpc('restore_contractor_team_payment_distribution_trash',{p_team_id:teamId,p_entry_id:item.id,p_entry_kind:item.entry_kind});setSaving(false);if(r.error){setMessage(r.error.message);return;}setTrashEntries(prev=>prev.filter(x=>!(x.id===item.id&&x.entry_kind===item.entry_kind)));setMessage('Entry restore ho gayi aur active Finance mein wapas aa gayi.');await load();};
 const permanentlyDeleteTrash=async()=>{if(!trashDeleteItem)return;const item=trashDeleteItem;setSaving(true);setMessage('');const r=await supabase.rpc('permanently_delete_contractor_team_payment_distribution_trash',{p_team_id:teamId,p_entry_id:item.id,p_entry_kind:item.entry_kind});setSaving(false);if(r.error){setMessage(r.error.message);return;}setTrashDeleteItem(null);setTrashEntries(prev=>prev.filter(x=>!(x.id===item.id&&x.entry_kind===item.entry_kind)));setMessage('Entry permanently delete ho gayi.');};
 const confirmDelete=async()=>{
  if(!deleteItem)return;setSaving(true);setMessage('');let r;
  if(deleteItem.entry_kind==='company_received'){
   r=await supabase.rpc('delete_contractor_team_company_receipt',{p_team_id:teamId,p_receipt_id:deleteItem.id});
  }else if(deleteItem.entry_kind==='worker_payment'){
   r=await supabase.rpc('delete_contractor_team_payment_distribution',{p_team_id:teamId,p_distribution_id:deleteItem.id});
  }else{
   r=await supabase.rpc('delete_contractor_team_worker_payment_by_team_id',{p_team_id:teamId,p_payment_id:deleteItem.id});
  }
  setSaving(false);if(r.error){setMessage(r.error.message);return;}
  setDeleteItem(null);setMessage('Entry Trash mein move ho gayi. Restore ya permanently delete kar sakte hain.');await load();
 };
 const hasSummary=summary!==null;
 const remaining=Number(summary?.remaining||0);
 const amountText=(value:number|string)=>hasSummary?money(value):'—';
  const completedLotValue=Number(lotSummary?.completed_lot_value||0),companyReceivedValue=Number(summary?.company_received||0);
  const hasReceivable=lotSummary!==null&&hasSummary;
  const companyReceivable=hasReceivable?Math.max(0,completedLotValue-companyReceivedValue):0,companyAdvance=hasReceivable?Math.max(0,companyReceivedValue-completedLotValue):0;
 const renderEntry=(item:History)=> <article className="tpd-entry" key={item.entry_kind+item.id}>
  <div className="tpd-entry-main"><div className="tpd-entry-title">{entryLabel(item)}</div><div className="tpd-meta">{dateText(item.occurred_at)}{item.note?' · '+item.note:''}</div></div>
  <div className="tpd-entry-side"><strong className={item.entry_kind==='company_received'?'tpd-in':'tpd-out'}>{item.entry_kind==='company_received'?'+':'−'}{money(item.amount)}</strong><div className="tpd-entry-actions"><button onClick={()=>beginEdit(item)}>Edit</button><button className="tpd-delete" onClick={()=>setDeleteItem(item)}>Delete</button></div></div>
 </article>;

 return <main className="tpd-page">
 <style>{`
 .tpd-page{min-height:100dvh;padding:12px 10px 110px;background:#fff;color:#111827;font-family:'Poppins',sans-serif}.tpd-shell{width:min(960px,100%);margin:auto}
 .tpd-top{display:flex;align-items:center;gap:9px;margin-bottom:14px}.tpd-back{width:38px;height:38px;border:1px solid #e5e7eb;border-radius:8px;background:#fff;color:#374151;font-size:21px;font-weight:900}
 .tpd-kicker{font-size:10px;letter-spacing:.16em;font-weight:950;color:#2563eb}.tpd-title{margin:3px 0 0;font-size:22px;line-height:1.15;font-weight:950}.tpd-sub{margin:4px 0 0;color:#6b7280;font-size:11px}
 .tpd-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}.tpd-btn{min-height:44px;padding:8px 12px;border:1px solid #2563eb;border-radius:8px;background:#2563eb;color:#fff;font-size:11px;font-weight:900;cursor:pointer}.tpd-btn.secondary{background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe}
 .tpd-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.tpd-card{min-width:0;min-height:108px;padding:12px;border:1px solid #e5e7eb;border-radius:12px;background:#fff;box-shadow:0 2px 8px rgba(17,24,39,.04);text-align:left;cursor:pointer}
 .tpd-card small{display:block;color:#6b7280;font-size:9px;font-weight:950;letter-spacing:.07em}.tpd-card strong{display:block;margin-top:8px;font-size:clamp(14px,2vw,19px);font-weight:950;overflow-wrap:anywhere}.tpd-card .tpd-hint{margin-top:7px;color:#6b7280;font-size:9px;line-height:1.35}
 .tpd-card.received strong,.tpd-card.positive strong{color:#15803d}.tpd-card.negative strong{color:#dc2626}.tpd-card.neutral strong{color:#6b7280}.tpd-card.count strong{color:#2563eb}.tpd-card.lot-value strong{color:#1d4ed8}.tpd-card.receivable strong{color:#b45309}.tpd-lot-summary{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}.tpd-lot-summary>div{padding:10px;border:1px solid #e5e7eb;border-radius:10px;background:#f8fafc}.tpd-lot-summary small{display:block;color:#6b7280;font-size:9px;font-weight:900}.tpd-lot-summary strong{display:block;margin-top:5px;font-size:14px}.tpd-lot-status{display:inline-flex;margin-top:5px;padding:4px 7px;border-radius:999px;font-size:9px;font-weight:900}.tpd-lot-status.pending{background:#fff7ed;color:#c2410c}.tpd-lot-status.completed{background:#ecfdf5;color:#15803d}
 .tpd-section{display:flex;align-items:center;justify-content:space-between;margin:20px 2px 9px;font-size:10px;font-weight:950;letter-spacing:.14em;color:#4b5563}
 .tpd-list{display:grid;gap:7px}.tpd-entry{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:11px;border:1px solid #e5e7eb;border-radius:10px;background:#fff}.tpd-entry-main{min-width:0}.tpd-entry-title{font-size:12px;font-weight:900;overflow-wrap:anywhere}.tpd-meta{margin-top:4px;font-size:10px;color:#6b7280;line-height:1.45;overflow-wrap:anywhere}
 .tpd-entry-side{display:grid;justify-items:end;gap:6px;flex-shrink:0}.tpd-entry-side strong{font-size:12px;white-space:nowrap}.tpd-in{color:#15803d}.tpd-out{color:#dc2626}.tpd-entry-actions{display:flex;gap:5px}.tpd-entry-actions button{border:1px solid #dbeafe;border-radius:6px;padding:4px 7px;background:#eff6ff;color:#1d4ed8;font-size:9px;font-weight:900}.tpd-entry-actions .tpd-delete{border-color:#fecaca;background:#fef2f2;color:#dc2626}
 .tpd-more{width:100%;min-height:38px;margin-top:8px;border:1px solid #d1d5db;border-radius:8px;background:#fff;color:#374151;font-size:11px;font-weight:900;cursor:pointer}
 .tpd-state{padding:15px;border:1px solid #e5e7eb;border-radius:10px;background:#f8f9fa;color:#6b7280;text-align:center;font-size:12px;line-height:1.5}
 .tpd-overlay{position:fixed;inset:0;z-index:1450;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:38px 10px 20px;background:rgba(17,24,39,.42);backdrop-filter:blur(3px)}
 .tpd-modal{width:min(480px,100%);max-height:calc(100dvh - 60px);overflow:auto;padding:15px;border:1px solid #e5e7eb;border-radius:12px;background:#fff;box-shadow:0 14px 36px rgba(17,24,39,.16)}
 .tpd-modal h2{margin:0 0 6px;font-size:17px;font-weight:950}.tpd-modal p{margin:0 0 12px;color:#6b7280;font-size:11px;line-height:1.5}
 .tpd-input{width:100%;box-sizing:border-box;min-height:43px;margin:5px 0;padding:0 10px;border:1px solid #d1d5db;border-radius:8px;background:#fff;color:#111827;font:inherit;font-size:13px}
 .tpd-worker-picker{position:relative;margin:5px 0 7px}.tpd-worker-trigger{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:48px;padding:0 13px;border:1px solid #bfdbfe;border-radius:10px;background:linear-gradient(180deg,#fff 0%,#f8fbff 100%);color:#111827;text-align:left;font:inherit;font-size:13px;font-weight:650;box-shadow:0 0 0 3px rgba(37,99,235,.07);cursor:pointer}.tpd-worker-trigger:focus-visible,.tpd-worker-option:focus-visible{outline:3px solid rgba(37,99,235,.22);outline-offset:2px}.tpd-worker-trigger span:first-child{display:flex;align-items:center;gap:10px;min-width:0}.tpd-worker-avatar{display:grid;place-items:center;flex:0 0 32px;width:32px;height:32px;border-radius:10px;background:#eff6ff;color:#2563eb;font-size:12px;font-weight:950}.tpd-worker-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tpd-worker-chevron{color:#64748b;font-size:16px;transition:transform .18s}.tpd-worker-trigger[aria-expanded=true] .tpd-worker-chevron{transform:rotate(180deg)}.tpd-worker-menu{position:absolute;top:calc(100% + 7px);left:0;right:0;z-index:5;max-height:220px;overflow:auto;padding:5px;border:1px solid #dbeafe;border-radius:12px;background:#fff;box-shadow:0 14px 30px rgba(15,23,42,.14)}.tpd-worker-option{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;padding:7px 9px;border:0;border-radius:8px;background:#fff;color:#111827;text-align:left;font:inherit;cursor:pointer;transition:background .15s}.tpd-worker-option:hover,.tpd-worker-option[aria-selected=true]{background:#eff6ff}.tpd-worker-option .tpd-worker-avatar{background:#f1f5f9;color:#475569}.tpd-worker-option[aria-selected=true] .tpd-worker-avatar{background:#dbeafe;color:#1d4ed8}.tpd-worker-option-copy{display:grid;min-width:0;gap:2px}.tpd-worker-option-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;font-weight:750}.tpd-worker-option-sub{color:#94a3b8;font-size:10px}.tpd-worker-check{margin-left:auto;color:#2563eb;font-weight:900}
 .tpd-modal-actions{display:flex;gap:7px;margin-top:10px}.tpd-modal-actions button{flex:1;min-height:41px;border-radius:8px;font-size:11px;font-weight:900;cursor:pointer}.tpd-cancel{border:1px solid #e5e7eb;background:#fff;color:#4b5563}.tpd-confirm{border:1px solid #2563eb;background:#2563eb;color:#fff}.tpd-danger{border:1px solid #dc2626;background:#dc2626;color:#fff}
 .tpd-close{float:right;border:0;background:transparent;font-size:22px;color:#6b7280}.tpd-alert{padding:9px;border-radius:8px;background:#fef2f2;color:#991b1b;font-size:11px;line-height:1.5}
 .tpd-trash-open{min-height:30px;padding:0 10px;border:1px solid #e5e7eb;border-radius:8px;background:#f8f9fa;color:#475569;font-size:10px;font-weight:900;cursor:pointer}.tpd-trash-entry{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:9px;padding:10px;border:1px solid #e5e7eb;border-radius:10px;background:#fff}.tpd-trash-actions{display:flex;gap:5px;align-items:center}.tpd-trash-actions button{min-height:30px;padding:0 8px;border:1px solid #bfdbfe;border-radius:7px;background:#eff6ff;color:#1d4ed8;font-size:9px;font-weight:900}.tpd-trash-actions .tpd-trash-permanent{border-color:#fecaca;background:#fef2f2;color:#dc2626}.tpd-trash-label{margin-top:4px;color:#b45309;font-size:9px;font-weight:900}
 @media(max-width:680px){.tpd-cards{grid-template-columns:1fr 1fr}.tpd-card{min-height:100px}.tpd-title{font-size:19px}}
 @media(max-width:370px){.tpd-entry{align-items:flex-start}.tpd-entry-side strong{font-size:10px}.tpd-entry-actions button{padding:4px 5px}}
 `}</style>
 <div className="tpd-shell">
  <header className="tpd-top"><button className="tpd-back" onClick={onBack} aria-label="Back to Team Finance">‹</button><div><div className="tpd-kicker">CONTRACTOR · TEAM FINANCE</div><h1 className="tpd-title">{hideWorkerPaymentAction?'Company Finance':'Team Payment Distribution'}</h1><p className="tpd-sub">{teamName} · Company receipts and worker payouts</p></div></header>
  <div className="tpd-actions"><button className="tpd-btn secondary" onClick={()=>{setMessage('');setReceiptOpen(true)}}>＋ Add Company Received</button>{!hideWorkerPaymentAction&&<button className="tpd-btn" onClick={()=>{setMessage('');setPaymentOpen(true)}}>＋ Pay Team Member</button>}</div>{hideWorkerPaymentAction&&<p className="tpd-state">Worker payments are recorded in Worker Side so the same payable payment is reflected in both finance views.</p>}
  {error&&<div className="tpd-state" role="status">{error}</div>}
  {loading&&!hasSummary&&<div className="tpd-state">Loading real payment records…</div>}
  <section className="tpd-cards">
    <button className={`tpd-card ${remaining>0?'positive':remaining<0?'negative':'neutral'}`} onClick={()=>setBalanceOpen(true)}><small>REMAINING BALANCE</small><strong>{hasSummary?`${remaining<0?'−':remaining>0?'+':''}${money(Math.abs(remaining))}`:'—'}</strong><div className="tpd-hint">{!hasSummary?'Balance unavailable until database summary loads':remaining<0?'Contractor Personal Contribution':remaining>0?'Remaining balance from company received':'No remaining balance'}</div></button>
    <button className="tpd-card count" onClick={()=>openHistory('paid')}><small>PAID TO WORKERS</small><strong>{hasSummary?`${Number(summary?.workers_paid_count||0).toLocaleString('en-PK')} Workers`:'—'}</strong><div className="tpd-hint">Unique workers paid · tap for paid history</div></button>
    <button className="tpd-card received" onClick={()=>openHistory('received')}><small>RECEIVED BALANCE</small><strong>{amountText(summary?.company_received||0)}</strong><div className="tpd-hint">Company payments received · tap for history</div></button>
    <button className="tpd-card" onClick={()=>openHistory('paid')}><small>PAID TOTAL AMOUNT</small><strong>{amountText(summary?.workers_paid||0)}</strong><div className="tpd-hint">All worker payouts · tap for history</div></button>
     <button className="tpd-card lot-value" onClick={()=>void openLotHistory()}><small>COMPANY LOT VALUE</small><strong>{lotSummary?money(lotSummary.total_lot_value):'—'}</strong><div className="tpd-hint">{lotSummary?Number(lotSummary.total_lots||0).toLocaleString('en-PK')+' lots · tap for history':lotSummaryError||'Lot summary unavailable'}</div></button>
     <button className="tpd-card receivable" onClick={()=>void openLotHistory()}><small>COMPANY RECEIVABLE</small><strong>{hasReceivable?money(companyReceivable):'—'}</strong><div className="tpd-hint">{!lotSummary?lotSummaryError||'Receivable unavailable':!hasSummary?'Company receipts summary unavailable':companyAdvance>0?'Company advance '+money(companyAdvance):'Completed lot value less company receipts'}</div></button>
   </section>
   <div className="tpd-section"><span>OVERALL HISTORY · {historyUnavailable?'Unavailable':`${history.length} entries`}</span><button className="tpd-trash-open" onClick={openTrash}>♻ Trash</button></div>
   <section className="tpd-list">{historyUnavailable?<div className="tpd-state">History database se load nahi ho saki. Entries available hone par yahan show hongi.</div>:overallHistory.length?overallHistory.map(renderEntry):<div className="tpd-state">Abhi koi received ya paid entry nahi hai.</div>}</section>
   {!historyUnavailable&&history.length>visibleCounts.all&&<button className="tpd-more" onClick={()=>showMore('all')}>More · Show {visibleCounts.all===5?'5':'10'} more</button>}
  {message&&!receiptOpen&&!paymentOpen&&!editItem&&!deleteItem&&<div className="tpd-state" style={{marginTop:10}}>{message}</div>}
 </div>

 {lotHistoryOpen&&<div className="tpd-overlay"><section className="tpd-modal" role="dialog" aria-modal="true" aria-label="Company lot history"><button className="tpd-close" onClick={()=>setLotHistoryOpen(false)}>×</button><h2>Company Lot History</h2><p>Finance summary only. Full lot details and photos remain in Team Dashboard.</p>{lotSummary&&<div className="tpd-lot-summary"><div><small>TOTAL LOT VALUE</small><strong>{money(lotSummary.total_lot_value)}</strong></div><div><small>PENDING WORK VALUE</small><strong>{money(lotSummary.pending_lot_value)}</strong></div><div><small>COMPLETED WORK VALUE</small><strong>{money(lotSummary.completed_lot_value)}</strong></div><div><small>COMPANY RECEIVABLE</small><strong>{hasReceivable?money(companyReceivable):'—'}</strong></div></div>}{hasReceivable&&companyAdvance>0&&<div className="tpd-state">Company advance: {money(companyAdvance)}</div>}{lotHistoryError&&<div className="tpd-state" role="alert">{lotHistoryError}</div>}<div className="tpd-list">{lotHistoryLoading&&!lotHistory.length?<div className="tpd-state">Loading company lot history…</div>:lotHistory.length?lotHistory.map(item=><article className="tpd-entry" key={item.id}><div className="tpd-entry-main"><div className="tpd-entry-title">Company lot</div><div className="tpd-meta">{dateText(item.occurred_at)}{item.company_completed_at?' · Completed '+dateText(item.company_completed_at):''}</div><span className={`tpd-lot-status ${item.company_work_status}`}>{item.company_work_status==='completed'?'Completed · Payment Due':'Work Received · Pending'}</span></div><div className="tpd-entry-side"><strong className="tpd-in">{money(item.total)}</strong></div></article>):!lotHistoryError?<div className="tpd-state">No company lots have been recorded for this team yet.</div>:null}</div>{lotHistoryHasMore&&<button className="tpd-more" disabled={lotHistoryLoading} onClick={()=>void loadMoreLotHistory()}>{lotHistoryLoading?'Loading…':'More · Show 10 more'}</button>}<div className="tpd-modal-actions"><button className="tpd-cancel" onClick={()=>setLotHistoryOpen(false)}>Close</button></div></section></div>}{receiptOpen&&<div className="tpd-overlay"><section className="tpd-modal" role="dialog" aria-modal="true" aria-label="Add company received payment"><button className="tpd-close" onClick={()=>setReceiptOpen(false)}>×</button><h2>Add Company Received</h2><p>Company se team/contract ke liye jo amount mila hai, woh enter karein.</p><input className="tpd-input" type="number" min="0.01" step="0.01" inputMode="decimal" placeholder="Amount (PKR)" value={receiptAmount} onChange={e=>setReceiptAmount(e.target.value)}/><input className="tpd-input" maxLength={240} placeholder="Optional note / reference" value={receiptNote} onChange={e=>setReceiptNote(e.target.value)}/>{message&&<div className="tpd-meta">{message}</div>}<div className="tpd-modal-actions"><button className="tpd-cancel" onClick={()=>setReceiptOpen(false)}>Cancel</button><button className="tpd-confirm" disabled={saving} onClick={()=>void saveReceipt()}>{saving?'Saving…':'Submit'}</button></div></section></div>}
 {paymentOpen&&<div className="tpd-overlay"><section className="tpd-modal" role="dialog" aria-modal="true" aria-label="Pay team member"><button className="tpd-close" onClick={()=>setPaymentOpen(false)}>×</button><h2>Pay Team Member</h2><p>Team member select karein, payment amount enter karein. Note optional hai.</p><div className="tpd-worker-picker"><button type="button" className="tpd-worker-trigger" aria-haspopup="listbox" aria-expanded={workerPickerOpen} onClick={()=>setWorkerPickerOpen(v=>!v)}><span>{workerId&&workers.find(w=>w.worker_profile_id===workerId)?<><span className="tpd-worker-avatar">{(workers.find(w=>w.worker_profile_id===workerId)?.display_name?.trim()||workers.find(w=>w.worker_profile_id===workerId)?.username?.trim()||'W').charAt(0).toUpperCase()}</span><span className="tpd-worker-name">{workers.find(w=>w.worker_profile_id===workerId)?.display_name?.trim()||workers.find(w=>w.worker_profile_id===workerId)?.username?.trim()||'Worker'}</span></>:<span className="tpd-worker-name" style={{color:'#64748b',fontWeight:500}}>Select team member</span>}</span><span className="tpd-worker-chevron">⌄</span></button>{workerPickerOpen&&<div className="tpd-worker-menu" role="listbox" aria-label="Select team member">{workersUnavailable||workers.length===0?<div className="tpd-state">No team members available.</div>:workers.map(w=>{const name=w.display_name?.trim()||w.username?.trim()||'Worker';return <button type="button" key={w.worker_profile_id} className="tpd-worker-option" role="option" aria-selected={workerId===w.worker_profile_id} onClick={()=>{setWorkerId(w.worker_profile_id);setWorkerPickerOpen(false)}}><span className="tpd-worker-avatar">{name.charAt(0).toUpperCase()}</span><span className="tpd-worker-option-copy"><span className="tpd-worker-option-name">{name}</span><span className="tpd-worker-option-sub">Team member</span></span>{workerId===w.worker_profile_id&&<span className="tpd-worker-check">✓</span>}</button>})}</div>}</div><input className="tpd-input" type="number" min="0.01" step="0.01" inputMode="decimal" placeholder="Payment amount (PKR)" value={paymentAmount} onChange={e=>setPaymentAmount(e.target.value)}/><input className="tpd-input" maxLength={240} placeholder="Optional note" value={paymentNote} onChange={e=>setPaymentNote(e.target.value)}/>{message&&<div className="tpd-meta">{message}</div>}<div className="tpd-modal-actions"><button className="tpd-cancel" onClick={()=>setPaymentOpen(false)}>Cancel</button><button className="tpd-confirm" disabled={saving} onClick={()=>void savePayment()}>{saving?'Saving…':'Submit Payment'}</button></div></section></div>}
 {balanceOpen&&<div className="tpd-overlay"><section className="tpd-modal" role="dialog" aria-modal="true" aria-label="Remaining balance details"><button className="tpd-close" onClick={()=>setBalanceOpen(false)}>×</button>{!hasSummary?<><h2>Balance Details Unavailable</h2><p>Database summary load hone ke baad real received, paid aur remaining amounts yahan show honge. Koi zero/fake amount display nahi kiya ja raha.</p></>:remaining>0?<><h2>Remaining Balance from Company Received</h2><p>Company se received amount workers ko paid amount se zyada hai. Ye company funds ka remaining balance hai.</p><strong className="tpd-in" style={{display:'block',fontSize:23}}>{money(remaining)}</strong></>:remaining<0?<><h2>Contractor Personal Contribution</h2><p>Workers ko paid amount company se received funds se zyada hai. Extra amount contractor ne apni pocket se contribute kiya.</p><strong className="tpd-out" style={{display:'block',fontSize:23}}>{money(summary?.personal_contribution||0)}</strong></>:<><h2>Balance Settled</h2><p>Company received amount aur workers paid amount barabar hain. Koi remaining balance ya personal contribution nahi.</p><strong style={{display:'block',fontSize:23,color:'#6b7280'}}>{money(0)}</strong></>}<div className="tpd-meta" style={{marginTop:12}}>Company received: {amountText(summary?.company_received||0)}<br/>Workers paid: {amountText(summary?.workers_paid||0)}</div><div className="tpd-modal-actions"><button className="tpd-confirm" onClick={()=>setBalanceOpen(false)}>Close</button></div></section></div>}
 {historyView&&<div className="tpd-overlay"><section className="tpd-modal" role="dialog" aria-modal="true" aria-label="Payment history"><button className="tpd-close" onClick={()=>setHistoryView(null)}>×</button><h2>{historyView==='received'?'Received Payments History':'Workers Paid History'}</h2><p>{historyView==='received'?'Sirf company se received payments.':'Sirf workers ko ki gayi payments.'}</p><div className="tpd-list">{historyUnavailable?<div className="tpd-state">Payment history abhi database se load nahi ho saki.</div>:modalHistory.length?modalHistory.map(renderEntry):<div className="tpd-state">Is category mein abhi koi entry nahi.</div>}</div>{filteredHistory.length>visibleCounts[historyView]&&<button className="tpd-more" onClick={()=>showMore(historyView)}>More · Show {visibleCounts[historyView]===5?'5':'10'} more</button>}{message&&<div className="tpd-meta">{message}</div>}<div className="tpd-modal-actions"><button className="tpd-cancel" onClick={()=>setHistoryView(null)}>Close</button></div></section></div>}
 {editItem&&<div className="tpd-overlay" style={{zIndex:1460}}><section className="tpd-modal" role="dialog" aria-modal="true" aria-label="Edit payment entry"><button className="tpd-close" onClick={()=>setEditItem(null)}>×</button><h2>Edit {editItem.entry_kind==='company_received'?'Received Payment':'Worker Payment'}</h2><p>{entryLabel(editItem)} · existing entry update hogi, duplicate create nahi hoga.</p><input className="tpd-input" type="number" min="0.01" step="0.01" value={editAmount} onChange={e=>setEditAmount(e.target.value)} placeholder="Amount (PKR)"/><input className="tpd-input" type="datetime-local" value={editDate} onChange={e=>setEditDate(e.target.value)} disabled={editItem.entry_kind==='legacy_worker_payment'}/><input className="tpd-input" maxLength={240} value={editNote} onChange={e=>setEditNote(e.target.value)} placeholder="Optional note"/>{message&&<div className="tpd-meta">{message}</div>}<div className="tpd-modal-actions"><button className="tpd-cancel" onClick={()=>setEditItem(null)}>Cancel</button><button className="tpd-confirm" disabled={saving} onClick={()=>void saveEdit()}>{saving?'Updating…':'Save Changes'}</button></div></section></div>}
 {trashOpen&&<div className="tpd-overlay"><section className="tpd-modal" role="dialog" aria-modal="true" aria-label="Payment distribution trash"><button className="tpd-close" onClick={()=>setTrashOpen(false)}>×</button><h2>Trash / Recycle Bin</h2><p>Deleted entries yahan temporarily rakhi jati hain. Restore karne par active history aur totals mein wapas aa jayengi.</p><div className="tpd-list">{trashLoading?<div className="tpd-state">Loading Trash…</div>:trashEntries.length?trashEntries.map(item=><article className="tpd-trash-entry" key={item.entry_kind+item.id}><div><div className="tpd-entry-title">{entryLabel(item)}</div><div className="tpd-meta">{dateText(item.occurred_at)} · Deleted {dateText(item.deleted_at)}</div><div className="tpd-trash-label">IN TRASH · {money(item.amount)}</div></div><div className="tpd-trash-actions"><button disabled={saving} onClick={()=>void restoreTrash(item)}>Restore</button><button className="tpd-trash-permanent" disabled={saving} onClick={()=>setTrashDeleteItem(item)}>Delete forever</button></div></article>):<div className="tpd-state">Trash empty hai. Deleted entries yahan show hongi.</div>}</div>{message&&<div className="tpd-meta">{message}</div>}<div className="tpd-modal-actions"><button className="tpd-cancel" onClick={()=>setTrashOpen(false)}>Close</button></div></section></div>}
 {trashDeleteItem&&<div className="tpd-overlay" style={{zIndex:1480}}><section className="tpd-modal" role="alertdialog" aria-modal="true" aria-label="Permanently delete trash entry"><h2>⚠️ Permanently delete?</h2><p>Ye entry permanently remove ho jayegi. Isay restore nahi kiya ja sakega.</p><div className="tpd-alert">{entryLabel(trashDeleteItem)} · {money(trashDeleteItem.amount)}</div>{message&&<div className="tpd-meta">{message}</div>}<div className="tpd-modal-actions"><button className="tpd-cancel" onClick={()=>setTrashDeleteItem(null)}>Cancel</button><button className="tpd-danger" disabled={saving} onClick={()=>void permanentlyDeleteTrash()}>Permanently Delete</button></div></section></div>}
 {deleteItem&&<div className="tpd-overlay" style={{zIndex:1470}}><section className="tpd-modal" role="alertdialog" aria-modal="true" aria-label="Confirm delete entry"><button className="tpd-close" onClick={()=>setDeleteItem(null)}>×</button><h2>⚠️ Are you sure?</h2><p>Ye entry active history aur totals se hide ho kar Trash mein chali jayegi. Wahan se restore ya permanently delete kar sakte hain.</p><div className="tpd-alert">{entryLabel(deleteItem)} · {money(deleteItem.amount)}</div>{message&&<div className="tpd-meta">{message}</div>}<div className="tpd-modal-actions"><button className="tpd-cancel" onClick={()=>setDeleteItem(null)}>Cancel</button><button className="tpd-danger" disabled={saving} onClick={()=>void confirmDelete()}>{saving?'Removing…':'Yes, Delete'}</button></div></section></div>}
 </main>;
}
