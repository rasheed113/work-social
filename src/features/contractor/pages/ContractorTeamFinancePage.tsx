import { WorkSocialPremiumLoader } from '../../../app/components/WorkSocialPremiumLoader';
import { useEffect, useMemo, useState } from 'react';
import { navigate } from '../../../app/Router';
import { useOverlayBack } from '../../../app/navigationHistory';
import { supabase } from '../../../lib/supabase/client';
import { TeamPaymentDistributionPanel } from './TeamPaymentDistributionPanel';

type Period='today'|'week'|'month'|'all';
type Finance={payable:number|string;paid:number|string;advance_paid:number|string;total_paid:number|string;due:number|string;paid_percent:number|string};
type Worker={worker_profile_id:string;work_id:string|null;display_name:string|null;username:string|null;avatar_url:string|null;payable:number|string;paid:number|string;advance_paid:number|string;total_paid:number|string;due:number|string;paid_percent:number|string};
type Payment={id:string;amount:number|string;payable_applied_amount:number|string;advance_amount:number|string;paid_at:string;note:string|null;payable_id:string;payable_amount:number|string;created_at:string};
type Payable={id:string;payable_amount:number|string;created_at:string;remaining:number|string};
type Work={id:string;item_name:string;size:string[]|null;quantity:number|string;rate:number|string;total:number|string;special_note:string|null;occurred_at:string;lifecycle_state:string};
type TeamContext={team_id:number;team_number:number;team_name:string};
const zero:Finance={payable:0,paid:0,advance_paid:0,total_paid:0,due:0,paid_percent:0};
const money=(v:number|string)=>`PKR ${Number(v||0).toLocaleString('en-PK',{maximumFractionDigits:2})}`;
const initials=(s:string)=>s.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase()||'W';
const bounds=(p:Period)=>{if(p==='all')return{start:'1970-01-01T00:00:00.000Z',end:'2999-12-31T00:00:00.000Z'};const now=new Date(),x=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Karachi',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now),y=x.find(a=>a.type==='year')!.value,m=x.find(a=>a.type==='month')!.value,d=x.find(a=>a.type==='day')!.value,base=new Date(`${y}-${m}-${d}T00:00:00+05:00`);if(p==='today')return{start:base.toISOString(),end:new Date(base.getTime()+86400000).toISOString()};if(p==='month'){const s=new Date(`${y}-${m}-01T00:00:00+05:00`),e=new Date(s);e.setUTCMonth(e.getUTCMonth()+1);return{start:s.toISOString(),end:e.toISOString()}}const s=new Date(base.getTime()-((base.getUTCDay()+6)%7)*86400000);return{start:s.toISOString(),end:new Date(s.getTime()+604800000).toISOString()}};
const dateText=(v:string)=>new Intl.DateTimeFormat('en-PK',{timeZone:'Asia/Karachi',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(v));
function Ring({f,small=false}:{f:Finance;small?:boolean}){const c=Math.max(0,Math.min(100,Number(f.paid_percent)||0)),a=Math.max(0,Number(f.advance_paid)||0),p=Math.max(0,Number(f.payable)||0),as=p+a?Math.min(100,a/(p+a)*100):0;return <div className={`tf-ring ${small?'small':''}`}><i className="tf-red"/><i className="tf-green" style={{background:`conic-gradient(#2563eb 0 ${c}%,transparent ${c}% 100%)`}}/><i className="tf-orange" style={{background:`conic-gradient(#d97706 0 ${as}%,transparent ${as}% 100%)`}}/><b>{c.toFixed(0)}<em>%</em><span>PAID COVERAGE</span></b></div>}
export function ContractorTeamFinancePage({teamNumber,inlineMode=false,initialSection,onBack,hideDistributionNavigation=false}:{teamNumber:string;inlineMode?:boolean;initialSection?:'payment-distribution';onBack?:()=>void;hideDistributionNavigation?:boolean}){
 const [teamId,setTeamId]=useState<number|null>(null),[teamContext,setTeamContext]=useState<TeamContext|null>(null),[showDistribution,setShowDistribution]=useState(()=>!hideDistributionNavigation&&(initialSection==='payment-distribution'||new URLSearchParams(window.location.search).get('section')==='payment-distribution'));
 const changeDistribution=(open:boolean)=>{setShowDistribution(open);if(inlineMode)return;const params=new URLSearchParams(window.location.search);if(open)params.set('section','payment-distribution');else params.delete('section');const query=params.toString();navigate(window.location.pathname+(query?'?'+query:''));};
 useEffect(()=>{if(inlineMode)return;const sync=()=>setShowDistribution(new URLSearchParams(window.location.search).get('section')==='payment-distribution');window.addEventListener('popstate',sync);window.addEventListener('work-social:navigation',sync);return()=>{window.removeEventListener('popstate',sync);window.removeEventListener('work-social:navigation',sync)}},[inlineMode]);
 const [period,setPeriod]=useState<Period>('all'),[summary,setSummary]=useState(zero),[workers,setWorkers]=useState<Worker[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const [selected,setSelected]=useState<Worker|null>(null),[mode,setMode]=useState<'payment'|'work'|null>(null),[detailPeriod,setDetailPeriod]=useState<Period>('all'),[detail,setDetail]=useState(zero),[payments,setPayments]=useState<Payment[]>([]),[works,setWorks]=useState<Work[]>([]),[payables,setPayables]=useState<Payable[]>([]),[message,setMessage]=useState(''),[saving,setSaving]=useState(false);
 const [menu,setMenu]=useState<string|null>(null),[editPayment,setEditPayment]=useState<Payment|null>(null),[deletePayment,setDeletePayment]=useState<Payment|null>(null),[editAmount,setEditAmount]=useState(''),[editNote,setEditNote]=useState(''),[actionBusy,setActionBusy]=useState(false),[actionMessage,setActionMessage]=useState('');
 const [payableId,setPayableId]=useState(''),[amount,setAmount]=useState(''),[note,setNote]=useState('');
 useOverlayBack(Boolean(selected && mode), () => { if (saving) return false; setSelected(null); setMode(null); return true; });
 useOverlayBack(Boolean(menu), () => { setMenu(null); return true; });
 useOverlayBack(Boolean(editPayment), () => { if (actionBusy) return false; setEditPayment(null); return true; });
 useOverlayBack(Boolean(deletePayment), () => { if (actionBusy) return false; setDeletePayment(null); return true; });
 useOverlayBack(Boolean(actionMessage && !editPayment && !deletePayment), () => { setActionMessage(''); return true; });
 const range=useMemo(()=>bounds(period),[period]);
 const load=async()=>{setLoading(true);setError('');const contextResult=await supabase.rpc('get_contractor_team_finance_context',{p_team_id:Number(teamNumber)});if(contextResult.error||!contextResult.data?.[0]){setTeamId(null);setTeamContext(null);setError(contextResult.error?.message||'This Team Finance workspace is unavailable or unauthorized.');setLoading(false);return}const context=contextResult.data[0] as TeamContext;setTeamId(context.team_id);setTeamContext(context);const [s,w]=await Promise.all([supabase.rpc('get_contractor_team_finance_summary_by_team_id',{p_team_id:context.team_id,p_start:range.start,p_end:range.end}),supabase.rpc('get_contractor_team_finance_workers_by_team_id',{p_team_id:context.team_id,p_start:range.start,p_end:range.end})]);if(s.error||w.error){setError(s.error?.message||w.error?.message||'Unable to load Team Finance.');setLoading(false);return}setSummary((s.data?.[0] as Finance)||zero);setWorkers((w.data||[]) as Worker[]);setLoading(false)};
 useEffect(()=>{void load()},[range.start,range.end,teamNumber]);
 const refreshDetail=async()=>{if(!teamId||!selected||!mode)return;const b=bounds(detailPeriod),f=await supabase.rpc('get_contractor_team_worker_finance_by_team_id',{p_team_id:teamId,p_worker_profile_id:selected.worker_profile_id,p_start:b.start,p_end:b.end});if(f.error){setError(f.error.message);return}setDetail((f.data?.[0] as Finance)||zero);if(mode==='payment'){const h=await supabase.rpc('get_contractor_team_worker_payment_history_by_team_id',{p_team_id:teamId,p_worker_profile_id:selected.worker_profile_id,p_start:b.start,p_end:b.end});if(!h.error)setPayments((h.data||[]) as Payment[])}else{const h=await supabase.rpc('get_contractor_team_worker_work_history_by_team_id',{p_team_id:teamId,p_worker_profile_id:selected.worker_profile_id,p_start:b.start,p_end:b.end});if(!h.error)setWorks((h.data||[]) as Work[])}};
 useEffect(()=>{void refreshDetail()},[selected,mode,detailPeriod,teamId]);
 const open=async(w:Worker,m:'payment'|'work')=>{if(!teamId)return;setSelected(w);setMode(m);setDetailPeriod('all');setMenu(null);setMessage('');setActionMessage('');setAmount('');setNote('');setPayableId('');if(m==='payment'){const q=await supabase.rpc('get_contractor_team_worker_payables_by_team_id',{p_team_id:teamId,p_worker_profile_id:w.worker_profile_id});if(q.error){setPayables([]);setMessage('Unable to load the real worker payable attribution.');return}const next=(q.data||[]) as Payable[];setPayables(next);setPayableId(next.filter(p=>Number(p.remaining)>0).map(p=>p.id).join(','))}};
 const record=async()=>{if(!teamId||!selected)return;const n=Number(amount),ids=payableId.split(',').filter(Boolean);if(!ids.length)return setMessage('Select at least one real payable attribution.');if(!Number.isFinite(n)||n<=0)return setMessage('Enter a valid payment amount.');setSaving(true);const r=await supabase.rpc('record_contractor_team_worker_payment_batch_by_team_id',{p_team_id:teamId,p_worker_profile_id:selected.worker_profile_id,p_payable_ids:ids,p_amount:n,p_paid_at:new Date().toISOString(),p_note:note.trim()||null});setSaving(false);if(r.error){setMessage(r.error.message);return}setAmount('');setNote('');setMessage('Payment recorded successfully.');await load();await refreshDetail()};
 const startEdit=(p:Payment)=>{setMenu(null);setEditPayment(p);setEditAmount(String(p.amount));setEditNote(p.note||'');setActionMessage('')};
 const submitEdit=async()=>{if(!teamId||!editPayment)return;const n=Number(editAmount);if(!Number.isFinite(n)||n<=0){setActionMessage('Enter a valid payment amount.');return}setActionBusy(true);const r=await supabase.rpc('edit_contractor_team_worker_payment_by_team_id',{p_team_id:teamId,p_payment_id:editPayment.id,p_amount:n,p_note:editNote.trim()||null});setActionBusy(false);if(r.error){setActionMessage(r.error.message);return}setEditPayment(null);setActionMessage('Changes successfully submitted.');await load();await refreshDetail()};
 const submitDelete=async()=>{if(!teamId||!deletePayment)return;setActionBusy(true);const r=await supabase.rpc('delete_contractor_team_worker_payment_by_team_id',{p_team_id:teamId,p_payment_id:deletePayment.id});setActionBusy(false);if(r.error){setActionMessage(r.error.message);return}setDeletePayment(null);setActionMessage('Deleted successfully.');await load();await refreshDetail()};
 const periods=(v:Period,set:(p:Period)=>void)=><div className="tf-period">{(['today','week','month','all'] as Period[]).map(p=><button key={p} className={v===p?'active':''} onClick={()=>set(p)}>{p==='week'?'WEEK':p.toUpperCase()}</button>)}</div>;
 if(!teamId&&!loading)return <main className="tf-page"><div className="tf-action"><div className="tf-action-icon">!</div><h2>Team Finance unavailable</h2><p>{error||'The selected team context could not be resolved. Finance will not fall back to Contractor Overview.'}</p><div className="tf-action-buttons"><button className="tf-cancel" onClick={()=>navigate('/work/contractor?view=overview')}>Back to Overview</button></div></div></main>;
 if(showDistribution&&teamId)return <TeamPaymentDistributionPanel teamId={teamId} teamName={teamContext?.team_name??'Team'} onBack={()=>changeDistribution(false)}/>;
 return <main className="tf-page"><style>{`.tf-page{min-height:100dvh;padding:12px 10px 110px;background:#fff;color:#111827;font-family:'Poppins',sans-serif}
.tf-shell{width:min(920px,100%);margin:auto}
.tf-top{display:flex;gap:8px;align-items:center}.tf-dist-nav{margin-left:auto;min-height:38px;padding:0 11px;border:1px solid #bfdbfe;border-radius:8px;background:#eff6ff;color:#1d4ed8;font-size:10px;font-weight:950;white-space:nowrap;cursor:pointer}
.tf-back,.tf-x,.tf-more{border:1px solid #e5e7eb;background:#fff;border-radius:8px;color:#374151;font-weight:950;cursor:pointer}
.tf-back{width:38px;height:38px;font-size:20px}
.tf-kicker{font-size:10px;font-weight:950;letter-spacing:.17em;color:#2563eb}
.tf-title{margin:4px 0 0;font-size:24px;line-height:1;font-weight:950;letter-spacing:-.04em;color:#111827}
.tf-sub{margin:4px 0 0;color:#4b5563;font-size:11px}
.tf-card{margin-top:11px;padding:13px;border:1px solid #e5e7eb;border-radius:12px;background:#fff;box-shadow:0 2px 8px rgba(17,24,39,.04)}
.tf-head{display:grid;grid-template-columns:165px 1fr;gap:12px;align-items:center}
.tf-ring{position:relative;width:148px;height:148px;display:grid;place-items:center;margin:auto}
.tf-ring i{position:absolute;inset:0;border-radius:50%}
.tf-red{background:#e5e7eb;mask:radial-gradient(farthest-side,transparent calc(100% - 8px),#000 calc(100% - 7px));-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 8px),#000 calc(100% - 7px))}
.tf-green{inset:13px!important;mask:radial-gradient(farthest-side,transparent calc(100% - 9px),#000 calc(100% - 8px));-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 9px),#000 calc(100% - 8px));transform:rotate(-90deg)}
.tf-orange{inset:29px!important;mask:radial-gradient(farthest-side,transparent calc(100% - 8px),#000 calc(100% - 7px));-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 8px),#000 calc(100% - 7px));transform:rotate(-90deg)}
.tf-ring b{position:absolute;inset:43px;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:50%;background:#f8f9fa;border:1px solid #e5e7eb;font-size:25px;color:#111827}
.tf-ring b em{font-style:normal;font-size:12px}
.tf-ring b span{margin-top:4px;color:#374151;font-size:10px;letter-spacing:.1em}
.tf-ring.small{width:108px;height:108px}.tf-ring.small b{inset:31px;font-size:19px}.tf-ring.small b span{font-size:10px}
.tf-metrics{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
.tf-metric{padding:9px 7px;border-radius:8px;background:#f8f9fa;border:1px solid #e5e7eb}
.tf-metric small{display:block;color:#374151;font-size:10px;font-weight:950;letter-spacing:.08em}
.tf-metric strong{display:block;margin-top:4px;font-size:13px;white-space:nowrap;color:#111827}
.red{color:#4b5563}.green{color:#15803d}.orange{color:#b45309}.due{color:#b45309}.purple{color:#1d4ed8}
.tf-legend{display:flex;justify-content:center;gap:10px;margin-top:8px;color:#4b5563;font-size:10px;font-weight:900}
.tf-period{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-top:9px}
.tf-period button{min-height:36px;border:1px solid #e5e7eb;border-radius:8px;background:#fff;color:#374151;font-size:10px;font-weight:950;cursor:pointer}
.tf-period button.active{background:#eff6ff;color:#1d4ed8;border-color:#93c5fd}
.tf-section{margin:14px 2px 7px;color:#374151;font-size:10px;font-weight:950;letter-spacing:.16em}
.tf-list{display:grid;gap:7px}
.tf-worker{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;padding:8px;border-radius:12px;border:1px solid #e5e7eb;background:#fff;box-shadow:0 1px 3px rgba(17,24,39,.04)}
.tf-id{display:flex;gap:8px;align-items:center;min-width:0}
.tf-avatar{width:36px;height:36px;flex:0 0 36px;border-radius:8px;overflow:hidden;display:grid;place-items:center;background:#eff6ff;color:#1d4ed8;font-size:12px;font-weight:950}
.tf-avatar img{width:100%;height:100%;object-fit:cover}
.tf-name{font-size:13px;font-weight:950;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#111827}
.tf-wid{margin-top:3px;color:#4b5563;font-size:10px}
.tf-nums{display:grid;grid-template-columns:repeat(4,minmax(55px,auto));gap:6px;text-align:right}
.tf-nums label{display:block;color:#374151;font-size:10px;font-weight:950}
.tf-nums strong{display:block;margin-top:3px;font-size:12px;white-space:nowrap}
.tf-actions{grid-column:1/-1;display:flex;gap:6px}
.tf-btn{flex:1;min-height:36px;border:1px solid #bfdbfe;border-radius:8px;background:#eff6ff;color:#1d4ed8;font-size:10px;font-weight:950;cursor:pointer}
.tf-btn:hover{background:#eff6ff}
.tf-btn.pay{background:#2563eb;color:#fff;border-color:#2563eb}.tf-btn.pay:hover{background:#1d4ed8}
.tf-state{padding:15px;border-radius:12px;background:#f8f9fa;border:1px solid #e5e7eb;color:#374151;font-size:12px;text-align:center}
.tf-overlay{position:fixed;inset:0;z-index:1400;padding:40px 10px 20px;overflow:auto;background:rgba(17,24,39,.38);backdrop-filter:blur(3px)}
.tf-modal{width:min(570px,100%);margin:auto;padding:13px;border:1px solid #e5e7eb;border-radius:12px;background:#fff;box-shadow:0 12px 32px rgba(17,24,39,.14)}
.tf-modal-head{display:flex;justify-content:space-between;align-items:center;gap:8px}
.tf-close{display:flex;align-items:center;gap:6px}
.tf-x{width:31px;height:31px}
.tf-detail{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:8px}
.tf-detail div{padding:8px;border-radius:8px;background:#f8f9fa;border:1px solid #e5e7eb}
.tf-detail small{display:block;color:#374151;font-size:10px;font-weight:950}
.tf-detail strong{display:block;margin-top:4px;font-size:12px}
.tf-history{display:grid;gap:6px;margin-top:10px}
.tf-row{position:relative;display:flex;justify-content:space-between;gap:8px;padding:9px 38px 9px 9px;border-radius:8px;background:#fff;border:1px solid #e5e7eb}
.tf-row-title{font-size:12px;font-weight:950;color:#111827}
.tf-row-meta{margin-top:3px;color:#4b5563;font-size:10px;line-height:1.45}
.tf-split{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;font-size:10px;font-weight:950}
.tf-row-amount{color:#15803d;font-size:12px;font-weight:950;white-space:nowrap}
.tf-more{position:absolute;right:7px;top:7px;width:28px;height:28px;border-radius:8px;font-size:17px;line-height:1}
.tf-menu{position:absolute;right:7px;top:39px;z-index:5;width:145px;padding:5px;border-radius:8px;background:#fff;border:1px solid #e5e7eb;box-shadow:0 8px 18px rgba(17,24,39,.12)}
.tf-menu button{width:100%;padding:10px;border:0;border-radius:6px;background:#fff;color:#374151;text-align:left;font-size:11px;font-weight:950;cursor:pointer}
.tf-menu button:hover{background:#f8f9fa}
.tf-menu .danger{color:#dc2626}
.tf-form{margin-top:10px;padding:10px;border-radius:10px;background:#f8f9fa;border:1px solid #e5e7eb}
.tf-form-title{font-size:10px;font-weight:950;color:#1d4ed8}
.tf-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.tf-input,.tf-select{width:100%;box-sizing:border-box;min-height:42px;margin-top:6px;padding:0 10px;border:1px solid #d1d5db;border-radius:8px;background:#fff;color:#111827;font:inherit;font-size:13px}
.tf-input:focus,.tf-select:focus{outline:2px solid #93c5fd;outline-offset:1px;border-color:#2563eb}
.tf-select[multiple]{height:90px;padding:6px}
.tf-save{width:100%;min-height:42px;margin-top:7px;border:1px solid #2563eb;border-radius:8px;background:#2563eb;color:#fff;font-size:11px;font-weight:950;cursor:pointer}
.tf-save:hover{background:#1d4ed8}.tf-save:disabled,.tf-confirm:disabled{opacity:.6;cursor:not-allowed}
.tf-msg{margin-top:5px;font-size:10px;font-weight:850;color:#15803d}
.tf-msg.err{color:#b91c1c}
.tf-note{margin-top:5px;color:#4b5563;font-size:10px;line-height:1.4}
.tf-action{width:min(470px,100%);margin:8vh auto 0;padding:16px;border-radius:12px;background:#fff;border:1px solid #e5e7eb;box-shadow:0 12px 32px rgba(17,24,39,.14);text-align:center}
.tf-action-icon{width:52px;height:52px;margin:0 auto 8px;display:grid;place-items:center;border-radius:12px;background:#eff6ff;color:#1d4ed8;font-size:24px}
.tf-action.danger .tf-action-icon{background:#fef2f2;color:#dc2626}
.tf-action h2{margin:0;font-size:17px;font-weight:950;color:#111827}
.tf-action p{margin:6px 0;color:#374151;font-size:11px;line-height:1.5}
.tf-action strong{color:#111827}
.tf-action-buttons{display:flex;gap:7px;margin-top:12px}
.tf-action-buttons button{flex:1;min-height:42px;border-radius:8px;font-size:11px;font-weight:950;cursor:pointer}
.tf-cancel{border:1px solid #e5e7eb;background:#fff;color:#374151}
.tf-confirm{border:1px solid #2563eb;background:#2563eb;color:#fff}
.tf-confirm:hover{background:#1d4ed8}
.tf-confirm.danger{border-color:#dc2626;background:#dc2626;color:#fff}
.tf-success{width:min(390px,100%);margin:12vh auto 0;padding:22px;border-radius:12px;background:#fff;border:1px solid #bbf7d0;text-align:center;box-shadow:0 12px 32px rgba(17,24,39,.14)}
.tf-success .tf-action-icon{background:#ecfdf5;color:#15803d}
.tf-back:focus-visible,.tf-x:focus-visible,.tf-more:focus-visible,.tf-btn:focus-visible,.tf-save:focus-visible,.tf-cancel:focus-visible,.tf-confirm:focus-visible,.tf-period button:focus-visible{outline:2px solid #2563eb;outline-offset:2px}
@media(max-width:680px){.tf-head{grid-template-columns:1fr}.tf-metrics{grid-template-columns:repeat(2,1fr)}.tf-detail{grid-template-columns:repeat(2,1fr)}}
@media(max-width:520px){.tf-worker{grid-template-columns:1fr}.tf-nums{grid-template-columns:repeat(2,1fr);text-align:left}.tf-actions{grid-column:auto;flex-direction:column}.tf-grid{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){.tf-page *{scroll-behavior:auto!important;transition:none!important;animation:none!important}}`}</style>
 <div className="tf-shell"><div className="tf-top"><button className="tf-back" onClick={()=>inlineMode?onBack?.():navigate(`/work/contractor?view=team-dashboard&team=${encodeURIComponent(teamContext?.team_number??teamNumber)}`)}>‹</button><div><div className="tf-kicker">TEAM FINANCE</div><h1 className="tf-title">{teamContext?.team_name??'Team'} Finance</h1><p className="tf-sub">Worker payable coverage · paid · advance · remaining · Team ID {teamContext?.team_id??'—'}</p></div>{!hideDistributionNavigation&&<button className="tf-dist-nav" onClick={()=>changeDistribution(true)}>Team Payment Distribution →</button>}</div>
 <section className="tf-card"><div className="tf-head"><Ring f={summary}/><div><div className="tf-metrics"><div className="tf-metric"><small>PAYABLE</small><strong className="red">{money(summary.payable)}</strong></div><div className="tf-metric"><small>PAID</small><strong className="green">{money(summary.paid)}</strong></div><div className="tf-metric"><small>ADVANCE BALANCE</small><strong className="orange">{money(summary.advance_paid)}</strong></div><div className="tf-metric"><small>TOTAL PAID</small><strong className="purple">{money(summary.total_paid)}</strong></div><div className="tf-metric"><small>DUE</small><strong className="due">{money(summary.due)}</strong></div></div><div className="tf-legend"><span>🔴 PAYABLE</span><span>🟢 PAID</span><span>🟠 ADVANCE</span></div></div></div>{periods(period,setPeriod)}</section>
 <div className="tf-section">WORKERS</div>{loading?<WorkSocialPremiumLoader title="Contractor Team Finance" message="Loading real Team Finance…" />:error?<div className="tf-state red">{error}</div>:!workers.length?<div className="tf-state">No approved worker membership records were found.</div>:<div className="tf-list">{workers.map(w=><article className="tf-worker" key={w.worker_profile_id}><div className="tf-id"><div className="tf-avatar">{w.avatar_url?<img src={w.avatar_url} alt=""/>:initials(w.display_name||w.username||'Worker')}</div><div><div className="tf-name">{w.display_name||w.username||'Work Social Worker'}</div><div className="tf-wid">Worker ID · {w.work_id||w.worker_profile_id}</div></div></div><div className="tf-nums"><div><label>PAYABLE</label><strong className="red">{money(w.payable)}</strong></div><div><label>PAID</label><strong className="green">{money(w.paid)}</strong></div><div><label>ADVANCE</label><strong className="orange">{money(w.advance_paid)}</strong></div><div><label>DUE</label><strong className="due">{money(w.due)}</strong></div></div><div className="tf-actions"><button className="tf-btn pay" onClick={()=>void open(w,'payment')}>View Payment</button><button className="tf-btn" onClick={()=>void open(w,'work')}>View Work</button></div></article>)}</div>}
 </div>
 {selected&&mode&&<div className="tf-overlay" onMouseDown={e=>{if(e.currentTarget===e.target){setSelected(null);setMode(null)}}}><section className="tf-modal" role="dialog" aria-modal="true" aria-label="Team Finance details"><div className="tf-modal-head"><div className="tf-id"><div className="tf-avatar">{selected.avatar_url?<img src={selected.avatar_url} alt=""/>:initials(selected.display_name||selected.username||'Worker')}</div><div><div className="tf-name">{selected.display_name||selected.username||'Work Social Worker'}</div><div className="tf-wid">Worker ID · {selected.work_id||selected.worker_profile_id}</div></div></div><button className="tf-x" onClick={()=>{setSelected(null);setMode(null)}}>×</button></div><Ring f={detail} small/><div className="tf-detail"><div><small>PAYABLE</small><strong className="red">{money(detail.payable)}</strong></div><div><small>PAID</small><strong className="green">{money(detail.paid)}</strong></div><div><small>ADVANCE</small><strong className="orange">{money(detail.advance_paid)}</strong></div><div><small>TOTAL PAID</small><strong className="purple">{money(detail.total_paid)}</strong></div><div><small>DUE</small><strong className="due">{money(detail.due)}</strong></div></div>{periods(detailPeriod,setDetailPeriod)}
 {mode==='payment'&&<div className="tf-form"><div className="tf-form-title">RECORD REAL PAYMENT</div><div className="tf-grid"><select className="tf-select" multiple value={payableId?payableId.split(','):[]} onChange={e=>setPayableId(Array.from(e.target.selectedOptions).map(o=>o.value).join(','))}>{payables.map(p=><option key={p.id} value={p.id}>{money(p.remaining)} due · {dateText(p.created_at)}</option>)}</select><input className="tf-input" inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Amount"/></div><input className="tf-input" value={note} onChange={e=>setNote(e.target.value)} placeholder="Optional note" maxLength={240}/><div className="tf-note">Payment settles selected payable first. Any final remainder becomes advance; accounting remains locked.</div><button className="tf-save" disabled={saving} onClick={()=>void record()}>{saving?'Recording…':'Record Payment'}</button>{message&&<div className={`tf-msg ${message.includes('successfully')?'':'err'}`}>{message}</div>}</div>}
 {mode==='payment'?<div className="tf-history">{payments.length?payments.map(p=><article className="tf-row" key={p.id}><div><div className="tf-row-title">Payment · {money(p.amount)}</div><div className="tf-row-meta">{dateText(p.paid_at)}{p.note?` · ${p.note}`:''}</div><div className="tf-split"><span className="green">PAID {money(p.payable_applied_amount)}</span>{Number(p.advance_amount)>0&&<span className="orange">ADVANCE {money(p.advance_amount)}</span>}</div></div><div className="tf-row-amount">{money(p.amount)}</div><button className="tf-more" onClick={()=>setMenu(menu===p.id?null:p.id)}>⋯</button>{menu===p.id&&<div className="tf-menu"><button onClick={()=>startEdit(p)}>✎ Edit payment</button><button className="danger" onClick={()=>{setMenu(null);setDeletePayment(p);setActionMessage('')}}>⌫ Delete payment</button></div>}</article>):<div className="tf-state">No payment events in this period.</div>}</div>:<div className="tf-history">{works.length?works.map(w=><article className="tf-row" key={w.id}><div><div className="tf-row-title">{w.item_name}</div><div className="tf-row-meta">{w.size?.join(' × ')||'No size'} · {w.quantity} pcs · Rate {money(w.rate)} · {dateText(w.occurred_at)}{w.lifecycle_state!=='active'?` · ${w.lifecycle_state}`:''}</div>{w.special_note&&<div className="tf-row-meta">{w.special_note}</div>}</div><div className="tf-row-amount" style={{color:'#4b5563'}}>{money(w.total)}</div></article>):<div className="tf-state">No Team Work entries in this period.</div>}</div>}</section></div>}
 {editPayment&&<div className="tf-overlay"><section className="tf-action" role="dialog" aria-modal="true" aria-label="Edit team payment"><div className="tf-action-icon">✎</div><h2>Edit paid amount</h2><p>Correct the recorded payment safely. <strong>Paid/advance allocation will be recalculated from the real payment order.</strong></p><input className="tf-input" inputMode="decimal" value={editAmount} onChange={e=>setEditAmount(e.target.value)} placeholder="Paid amount"/><input className="tf-input" value={editNote} onChange={e=>setEditNote(e.target.value)} placeholder="Optional note" maxLength={240}/>{actionMessage&&<div className="tf-msg err">{actionMessage}</div>}<div className="tf-action-buttons"><button className="tf-cancel" onClick={()=>setEditPayment(null)}>Cancel</button><button className="tf-confirm" disabled={actionBusy} onClick={()=>void submitEdit()}>{actionBusy?'Submitting…':'Save changes'}</button></div></section></div>}
 {deletePayment&&<div className="tf-overlay"><section className="tf-action danger" role="alertdialog" aria-modal="true" aria-label="Delete team payment"><div className="tf-action-icon">!</div><h2>Delete payment?</h2><p>This will remove <strong>{money(deletePayment.amount)}</strong> from active Team Finance totals and the worker's received ledger. The payment row remains preserved for audit history.</p>{actionMessage&&<div className="tf-msg err">{actionMessage}</div>}<div className="tf-action-buttons"><button className="tf-cancel" onClick={()=>setDeletePayment(null)}>Keep payment</button><button className="tf-confirm danger" disabled={actionBusy} onClick={()=>void submitDelete()}>{actionBusy?'Deleting…':'Delete payment'}</button></div></section></div>}
 {actionMessage&&!editPayment&&!deletePayment&&<div className="tf-overlay"><section className="tf-success" role="dialog" aria-modal="true" aria-label="Team Finance result"><div className="tf-action-icon">✓</div><h2>{actionMessage}</h2><p>Team Finance and the worker received ledger have been refreshed from the real database.</p><button className="tf-save" onClick={()=>setActionMessage('')}>Done</button></section></div>}
 </main>;
}
