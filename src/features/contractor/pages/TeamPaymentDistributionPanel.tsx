import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase/client';

type Worker = { worker_profile_id:string; work_id:string|null; display_name:string|null; username:string|null; avatar_url:string|null };
type Summary = { company_received:number|string; workers_paid:number|string; remaining:number|string; personal_contribution:number|string; workers_paid_count:number|string };
type History = { id:string; entry_kind:'company_received'|'worker_payment'; worker_profile_id:string|null; worker_name:string|null; amount:number|string; occurred_at:string; note:string|null };
type Props = { teamId:number; teamName:string; onBack:()=>void };
const money=(v:number|string)=>`PKR ${Number(v||0).toLocaleString('en-PK',{maximumFractionDigits:2})}`;
const dateText=(v:string)=>new Intl.DateTimeFormat('en-PK',{timeZone:'Asia/Karachi',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(v));

export function TeamPaymentDistributionPanel({teamId,teamName,onBack}:Props){
 const [summary,setSummary]=useState<Summary>({company_received:0,workers_paid:0,remaining:0,personal_contribution:0,workers_paid_count:0});
 const [workers,setWorkers]=useState<Worker[]>([]);
 const [history,setHistory]=useState<History[]>([]);
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const [receiptOpen,setReceiptOpen]=useState(false),[paymentOpen,setPaymentOpen]=useState(false),[balanceOpen,setBalanceOpen]=useState(false);
 const [receiptAmount,setReceiptAmount]=useState(''),[receiptNote,setReceiptNote]=useState('');
 const [workerId,setWorkerId]=useState(''),[paymentAmount,setPaymentAmount]=useState(''),[paymentNote,setPaymentNote]=useState('');

 const load=useCallback(async()=>{
  setLoading(true);setError('');
  const [s,w,h]=await Promise.all([
   supabase.rpc('get_contractor_team_payment_distribution_summary',{p_team_id:teamId}),
   supabase.rpc('get_contractor_team_payment_distribution_workers',{p_team_id:teamId}),
   supabase.rpc('get_contractor_team_payment_distribution_history',{p_team_id:teamId})
  ]);
  if(s.error||w.error||h.error){setError(s.error?.message||w.error?.message||h.error?.message||'Unable to load Team Payment Distribution.');setLoading(false);return}
  if(!s.data?.[0]){setError('Team not found or access denied.');setLoading(false);return}
  setSummary(s.data[0] as Summary);setWorkers((w.data||[]) as Worker[]);setHistory((h.data||[]) as History[]);setLoading(false);
 },[teamId]);
 useEffect(()=>{void load()},[load]);

 const saveReceipt=async()=>{
  const n=Number(receiptAmount);if(!Number.isFinite(n)||n<=0){setMessage('Company received amount zero se zyada hona chahiye.');return}
  setSaving(true);setMessage('');
  const r=await supabase.rpc('record_contractor_team_company_receipt',{p_team_id:teamId,p_amount:n,p_received_at:new Date().toISOString(),p_note:receiptNote.trim()||null});
  setSaving(false);if(r.error){setMessage(r.error.message);return}
  setReceiptAmount('');setReceiptNote('');setReceiptOpen(false);setMessage('Company received payment successfully recorded.');await load();
 };
 const savePayment=async()=>{
  const n=Number(paymentAmount);if(!workerId){setMessage('Pehle team member select karein.');return}
  if(!Number.isFinite(n)||n<=0){setMessage('Worker payment zero se zyada hona chahiye.');return}
  setSaving(true);setMessage('');
  const r=await supabase.rpc('record_contractor_team_payment_distribution',{p_team_id:teamId,p_worker_profile_id:workerId,p_amount:n,p_paid_at:new Date().toISOString(),p_note:paymentNote.trim()||null});
  setSaving(false);if(r.error){setMessage(r.error.message);return}
  setPaymentAmount('');setPaymentNote('');setPaymentOpen(false);setMessage('Worker payment successfully recorded and synced to worker Finance.');await load();
 };
 const remaining=Number(summary.remaining||0),personal=Number(summary.personal_contribution||0);
 return <main className="tpd-page">
  <style>{`
  .tpd-page{min-height:100dvh;padding:12px 10px 110px;background:#fff;color:#111827;font-family:'Poppins',sans-serif}
  .tpd-shell{width:min(920px,100%);margin:auto}.tpd-top{display:flex;align-items:center;gap:9px;margin-bottom:14px}
  .tpd-back{width:38px;height:38px;border:1px solid #e5e7eb;border-radius:8px;background:#fff;color:#374151;font-size:21px;font-weight:900}
  .tpd-kicker{font-size:10px;letter-spacing:.16em;font-weight:950;color:#2563eb}.tpd-title{margin:3px 0 0;font-size:22px;line-height:1.15;font-weight:950}
  .tpd-sub{margin:4px 0 0;color:#6b7280;font-size:11px}.tpd-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}
  .tpd-btn{min-height:44px;padding:8px 12px;border:1px solid #2563eb;border-radius:8px;background:#2563eb;color:#fff;font-size:11px;font-weight:900;cursor:pointer}
  .tpd-btn.secondary{background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe}
  .tpd-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
  .tpd-card{min-width:0;padding:12px;border:1px solid #e5e7eb;border-radius:12px;background:#fff;box-shadow:0 2px 8px rgba(17,24,39,.04)}
  .tpd-card small{display:block;color:#6b7280;font-size:10px;font-weight:900;letter-spacing:.08em}
  .tpd-card strong{display:block;margin-top:7px;font-size:clamp(14px,2.2vw,20px);font-weight:950;overflow-wrap:anywhere}
  .tpd-card.count strong{color:#2563eb}.tpd-card.received strong{color:#15803d}
  .tpd-card.balance{cursor:pointer;text-align:left}.tpd-card.balance.positive strong{color:#15803d}.tpd-card.balance.negative strong{color:#dc2626}.tpd-card.balance.zero strong{color:#6b7280}
  .tpd-hint{margin-top:6px;color:#6b7280;font-size:9px}
  .tpd-section{margin:18px 2px 8px;font-size:10px;font-weight:950;letter-spacing:.14em;color:#4b5563}
  .tpd-history{display:grid;gap:7px}.tpd-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px;border:1px solid #e5e7eb;border-radius:10px;background:#fff}
  .tpd-row-title{font-size:12px;font-weight:900}.tpd-row-meta{margin-top:4px;font-size:10px;color:#6b7280;line-height:1.45}
  .tpd-amount{font-size:12px;font-weight:950;white-space:nowrap}.tpd-amount.in{color:#15803d}.tpd-amount.out{color:#dc2626}
  .tpd-state{padding:15px;border:1px solid #e5e7eb;border-radius:10px;background:#f8f9fa;color:#6b7280;text-align:center;font-size:12px}
  .tpd-overlay{position:fixed;inset:0;z-index:1450;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:45px 10px 20px;background:rgba(17,24,39,.4);backdrop-filter:blur(3px)}
  .tpd-modal{width:min(460px,100%);padding:15px;border:1px solid #e5e7eb;border-radius:12px;background:#fff;box-shadow:0 14px 36px rgba(17,24,39,.16)}
  .tpd-modal h2{margin:0 0 6px;font-size:17px;font-weight:950}.tpd-modal p{margin:0 0 12px;color:#6b7280;font-size:11px;line-height:1.5}
  .tpd-input,.tpd-select{width:100%;box-sizing:border-box;min-height:43px;margin:5px 0;padding:0 10px;border:1px solid #d1d5db;border-radius:8px;background:#fff;color:#111827;font:inherit;font-size:13px}
  .tpd-modal-actions{display:flex;gap:7px;margin-top:8px}.tpd-modal-actions button{flex:1;min-height:41px;border-radius:8px;font-size:11px;font-weight:900;cursor:pointer}
  .tpd-cancel{border:1px solid #e5e7eb;background:#fff;color:#4b5563}.tpd-confirm{border:1px solid #2563eb;background:#2563eb;color:#fff}
  .tpd-close{float:right;border:0;background:transparent;font-size:22px;color:#6b7280}
  .tpd-worker-option{display:flex;align-items:center;gap:8px}
  @media(max-width:560px){.tpd-cards{grid-template-columns:1fr 1fr}.tpd-card.balance{grid-column:auto}.tpd-title{font-size:19px}}
  `}</style>
  <div className="tpd-shell">
   <header className="tpd-top"><button className="tpd-back" onClick={onBack} aria-label="Back to Team Finance">‹</button><div><div className="tpd-kicker">CONTRACTOR · TEAM FINANCE</div><h1 className="tpd-title">Team Payment Distribution</h1><p className="tpd-sub">{teamName} · Company receipts and worker payouts</p></div></header>
   <div className="tpd-actions"><button className="tpd-btn secondary" onClick={()=>{setMessage('');setReceiptOpen(true)}}>＋ Add Company Received</button><button className="tpd-btn" onClick={()=>{setMessage('');setPaymentOpen(true)}}>＋ Pay Team Member</button></div>
   {error?<div className="tpd-state">{error}</div>:loading?<div className="tpd-state">Loading real payment records…</div>:<>
    <section className="tpd-cards">
     <div className="tpd-card received"><small>COMPANY RECEIVED</small><strong>{money(summary.company_received)}</strong><div className="tpd-hint">Total company payments received</div></div>
     <div className="tpd-card"><small>WORKERS PAID</small><strong>{money(summary.workers_paid)}</strong><div className="tpd-hint">Total distributed to team members</div></div>
     <button className={`tpd-card balance ${remaining>0?'positive':remaining<0?'negative':'zero'}`} onClick={()=>setBalanceOpen(true)}><small>REMAINING BALANCE</small><strong>{remaining<0?'−':'+'}{money(Math.abs(remaining))}</strong><div className="tpd-hint">Tap to view balance / personal contribution</div></button>
     <div className="tpd-card count"><small>WORKERS PAID · COUNT</small><strong>{Number(summary.workers_paid_count||0).toLocaleString('en-PK')}</strong><div className="tpd-hint">Unique workers · repeat payments count once</div></div>
    </section>
    <div className="tpd-section">PAYMENT HISTORY</div>
    <section className="tpd-history">{history.length?history.map(item=><article className="tpd-row" key={item.id}><div><div className="tpd-row-title">{item.entry_kind==='company_received'?'Company payment received':`Paid to ${item.worker_name||'Worker'}`}</div><div className="tpd-row-meta">{dateText(item.occurred_at)}{item.note? ` · ${item.note}`:''}</div></div><div className={`tpd-amount ${item.entry_kind==='company_received'?'in':'out'}`}>{item.entry_kind==='company_received'?'+':'−'}{money(item.amount)}</div></article>):<div className="tpd-state">Abhi koi company receipt ya worker payment record nahi hai.</div>}</section>
   </>}
   {message&&!receiptOpen&&!paymentOpen&&<div className="tpd-state" style={{marginTop:10}}>{message}</div>}
  </div>
  {receiptOpen&&<div className="tpd-overlay"><section className="tpd-modal" role="dialog" aria-modal="true" aria-label="Add company received payment"><button className="tpd-close" onClick={()=>setReceiptOpen(false)}>×</button><h2>Add Company Received</h2><p>Company se team/contract ke liye jo amount mila hai, yahan record karein.</p><input className="tpd-input" type="number" min="0.01" step="0.01" inputMode="decimal" placeholder="Amount (PKR)" value={receiptAmount} onChange={e=>setReceiptAmount(e.target.value)}/><input className="tpd-input" maxLength={240} placeholder="Optional note / reference" value={receiptNote} onChange={e=>setReceiptNote(e.target.value)}/>{message&&<div className="tpd-row-meta">{message}</div>}<div className="tpd-modal-actions"><button className="tpd-cancel" onClick={()=>setReceiptOpen(false)}>Cancel</button><button className="tpd-confirm" disabled={saving} onClick={()=>void saveReceipt()}>{saving?'Saving…':'Save Received'}</button></div></section></div>}
  {paymentOpen&&<div className="tpd-overlay"><section className="tpd-modal" role="dialog" aria-modal="true" aria-label="Pay team member"><button className="tpd-close" onClick={()=>setPaymentOpen(false)}>×</button><h2>Pay Team Member</h2><p>Worker select karein aur actual paid amount record karein. Payment worker ke Finance received ledger mein bhi sync hogi.</p><select className="tpd-select" value={workerId} onChange={e=>setWorkerId(e.target.value)}><option value="">Select team member</option>{workers.map(w=><option key={w.worker_profile_id} value={w.worker_profile_id}>{w.display_name||w.username||'Worker'} · {w.work_id||'ID unavailable'}</option>)}</select><input className="tpd-input" type="number" min="0.01" step="0.01" inputMode="decimal" placeholder="Payment amount (PKR)" value={paymentAmount} onChange={e=>setPaymentAmount(e.target.value)}/><input className="tpd-input" maxLength={240} placeholder="Optional payment note" value={paymentNote} onChange={e=>setPaymentNote(e.target.value)}/>{message&&<div className="tpd-row-meta">{message}</div>}<div className="tpd-modal-actions"><button className="tpd-cancel" onClick={()=>setPaymentOpen(false)}>Cancel</button><button className="tpd-confirm" disabled={saving} onClick={()=>void savePayment()}>{saving?'Recording…':'Confirm Payment'}</button></div></section></div>}
  {balanceOpen&&<div className="tpd-overlay"><section className="tpd-modal" role="dialog" aria-modal="true" aria-label="Remaining balance details"><button className="tpd-close" onClick={()=>setBalanceOpen(false)}>×</button>{remaining>0?<><h2>Company Funds Remaining</h2><p>Company se received amount workers ko paid amount se zyada hai. Ye available balance hai.</p><strong style={{display:'block',fontSize:23,color:'#15803d'}}>{money(remaining)}</strong></>:remaining<0?<><h2>Contractor Personal Contribution</h2><p>Workers ko paid amount company se received funds se zyada hai. Extra amount contractor ne apni pocket se contribute kiya.</p><strong style={{display:'block',fontSize:23,color:'#dc2626'}}>{money(personal)}</strong></>:<><h2>Balance Settled</h2><p>Company received amount aur workers paid amount barabar hain. Koi remaining balance ya personal contribution nahi.</p><strong style={{display:'block',fontSize:23,color:'#6b7280'}}>{money(0)}</strong></>}<div className="tpd-row-meta" style={{marginTop:12}}>Company received: {money(summary.company_received)}<br/>Workers paid: {money(summary.workers_paid)}</div><div className="tpd-modal-actions"><button className="tpd-confirm" onClick={()=>setBalanceOpen(false)}>Close</button></div></section></div>}
 </main>;
}
