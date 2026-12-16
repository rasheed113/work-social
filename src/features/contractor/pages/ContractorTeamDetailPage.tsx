import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { navigate } from '../../../app/Router';
import { supabase } from '../../../lib/supabase/client';

interface Props { profileId: string; teamNumber: string; }
type Row = { team_id:number; team_number:number; team_name:string; worker_count:number|string; taken_pieces:number|string; taken_amount:number|string; completed_pieces:number|string; completed_amount:number|string; worker_profile_id:string|null; work_id:string|null; worker_display_name:string|null; worker_username:string|null; worker_avatar_url:string|null; worker_completed_pieces:number|string; worker_completed_amount:number|string; worker_entry_count:number|string };
const n=(v:number|string|null|undefined)=>Math.max(0,Number(v)||0);
const pcs=(v:number|string|null|undefined)=>n(v).toLocaleString('en-PK',{maximumFractionDigits:0});
const pkr=(v:number|string|null|undefined)=>`PKR ${n(v).toLocaleString('en-PK',{maximumFractionDigits:0})}`;
const pct=(done:number,taken:number)=>taken>0?Math.min(100,Math.max(0,(done/taken)*100)):0;
const initials=(name:string)=>{const v=name.trim();return v?v.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase():'W'};

export function ContractorTeamDetailPage({profileId,teamNumber}:Props){
 const [rows,setRows]=useState<Row[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const load=async()=>{setLoading(true);setError('');const number=Number(teamNumber);if(!Number.isSafeInteger(number)||number<100001){setError('This team link is invalid.');setRows([]);setLoading(false);return;}const r=await supabase.rpc('get_contractor_team_detail',{p_team_number:number});if(r.error){console.error('get_contractor_team_detail failed',r.error);setError('We could not load this team. Please try again.');setRows([])}else setRows((r.data??[]) as Row[]);setLoading(false)};
 useEffect(()=>{void load()},[profileId,teamNumber]);
 const s=useMemo(()=>{const x=rows[0],taken=n(x?.taken_pieces),done=n(x?.completed_pieces);return {id:x?.team_id??0,number:x?.team_number??Number(teamNumber),name:x?.team_name??'Team',workers:n(x?.worker_count),taken,takenAmount:n(x?.taken_amount),done,doneAmount:n(x?.completed_amount),remaining:Math.max(taken-done,0),completion:pct(done,taken)}},[rows,teamNumber]);
 const state=s.taken>0?(s.remaining===0?'COMPLETE':'IN PROGRESS'):'NO WORK';
 const workers=rows.filter(x=>x.worker_profile_id);
 return <main className="ctd3"><style>{`body:has(.ctd3) .work-social-router-shell>nav{display:none!important}
.ctd3{min-height:100dvh;padding:14px 12px 34px;box-sizing:border-box;background:#fff;color:#111827;font-family:'Poppins',sans-serif}
.ctd3s{width:min(820px,100%);margin:auto}
.ctd3top{display:flex;align-items:center;gap:9px;margin-bottom:11px}
.ctd3back,.ctd3btn,.ctd3retry{font:inherit;cursor:pointer}
.ctd3back{width:40px;height:40px;border:1px solid #e5e7eb;border-radius:8px;background:#fff;color:#111827;box-shadow:0 1px 2px rgba(17,24,39,.05);font-size:21px;font-weight:950}
.ctd3k{font-size:10px;font-weight:950;letter-spacing:.18em;color:#2563eb}
.ctd3r{margin-top:3px;font-size:10px;color:#4B5563;font-weight:800}
.ctd3hero,.ctd3worker,.ctd3state{border:1px solid #e5e7eb;background:#fff;box-shadow:0 2px 8px rgba(17,24,39,.04)}
.ctd3hero{position:relative;overflow:hidden;padding:18px;border-radius:12px;background:#fff}
.ctd3id{display:flex;justify-content:space-between;gap:12px}
.ctd3name{margin:0;min-width:0;font-size:clamp(28px,7vw,42px);line-height:.98;font-weight:950;letter-spacing:-.055em;overflow-wrap:anywhere;color:#111827}
.ctd3num{margin-top:7px;font-size:10px;color:#4B5563;font-weight:900;letter-spacing:.08em}
.ctd3status{padding:7px 9px;height:max-content;border-radius:999px;font-size:10px;font-weight:950;white-space:nowrap}
.complete{background:#ecfdf5;color:#047857;border:1px solid #a7f3d0}
.progress{background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe}
.idle{background:#f8f9fa;color:#4b5563;border:1px solid #e5e7eb}
.ctd3progress{display:grid;grid-template-columns:142px minmax(0,1fr);gap:18px;align-items:center;margin-top:20px}
.ctd3ring{width:142px;height:142px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#2563eb calc(var(--p)*1%),#e5e7eb 0)}
.ctd3ringin{width:112px;height:112px;border-radius:50%;display:grid;place-items:center;background:#fff;border:1px solid #e5e7eb}
.ctd3pct{font-size:28px;font-weight:950;color:#1d4ed8;text-align:center}
.ctd3pcap{font-size:10px;color:#4B5563;font-weight:900;letter-spacing:.12em;text-transform:uppercase}
.ctd3kpis{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ctd3kpi{padding:11px;border-radius:8px;background:#f8f9fa;border:1px solid #e5e7eb;min-width:0}
.ctd3lab{font-size:10px;color:#4b5563;font-weight:950;letter-spacing:.11em;text-transform:uppercase}
.ctd3val{margin-top:4px;font-size:15px;font-weight:950;overflow-wrap:anywhere;color:#111827}
.ctd3sub{margin-top:2px;font-size:10px;color:#4B5563}
.ctd3actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:13px}
.ctd3btn{min-height:42px;border-radius:8px;border:1px solid #e5e7eb;background:#fff;color:#374151;font-size:10px;font-weight:950;box-shadow:0 1px 2px rgba(17,24,39,.04)}
.ctd3btn.primary{background:#2563eb;border-color:#2563eb;color:#fff}
.ctd3btn.primary:hover,.ctd3retry:hover{background:#1d4ed8;border-color:#1d4ed8}
.ctd3section{margin-top:16px}
.ctd3head{display:flex;justify-content:space-between;align-items:end;margin:0 3px 9px}
.ctd3title{font-size:11px;font-weight:950;letter-spacing:.15em;color:#374151}
.ctd3count{font-size:10px;color:#4B5563;font-weight:900}
.ctd3list{display:grid;gap:8px}
.ctd3worker{padding:12px;border-radius:12px}
.ctd3wh{display:flex;align-items:center;gap:10px}
.ctd3avatar{width:44px;height:44px;flex:0 0 auto;border-radius:8px;display:grid;place-items:center;overflow:hidden;background:#eff6ff;color:#1d4ed8;font-size:14px;font-weight:950}
.ctd3avatar img{width:100%;height:100%;object-fit:cover}
.ctd3wn{min-width:0}
.ctd3wname{font-size:13px;font-weight:950;overflow-wrap:anywhere;color:#111827}
.ctd3wuser{font-size:10px;color:#4B5563;margin-top:2px;overflow-wrap:anywhere}
.ctd3wid{margin-left:auto;max-width:42%;font-size:10px;color:#4B5563;text-align:right;overflow-wrap:anywhere}
.ctd3wg{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:9px}
.ctd3wm{padding:8px 9px;border-radius:8px;background:#f8f9fa;border:1px solid #e5e7eb}
.ctd3wm .ctd3val{font-size:12px}
.ctd3bar{height:7px;margin-top:7px;border-radius:999px;background:#e5e7eb;overflow:hidden}
.ctd3fill{height:100%;background:#2563eb;border-radius:inherit}
.ctd3note{margin-top:7px;font-size:10px;color:#4b5563;line-height:1.4}
.ctd3truth{margin-top:7px;padding:8px 9px;border-radius:8px;background:#f8f9fa;border:1px solid #e5e7eb;color:#4b5563;font-size:10px;line-height:1.35}
.ctd3state{padding:24px 18px;border-radius:12px;text-align:center}
.ctd3state strong{font-size:15px;color:#111827}
.ctd3state p{max-width:460px;margin:6px auto 0;color:#4b5563;font-size:10px;line-height:1.5}
.ctd3retry{margin-top:12px;min-height:40px;padding:0 15px;border:1px solid #2563eb;border-radius:8px;background:#2563eb;color:#fff;font-size:10px;font-weight:950}
.ctd3sk{height:350px;position:relative;overflow:hidden;background:#f8f9fa}
.ctd3sk:after{content:"";position:absolute;inset:0;transform:translateX(-100%);background:linear-gradient(90deg,transparent,rgba(255,255,255,.8),transparent);animation:sh 1.7s infinite}
@keyframes sh{to{transform:translateX(100%)}}
.ctd3btn:focus-visible,.ctd3back:focus-visible,.ctd3retry:focus-visible{outline:2px solid #2563eb;outline-offset:3px}
@media(max-width:620px){.ctd3progress{grid-template-columns:108px minmax(0,1fr);gap:11px}.ctd3ring{width:108px;height:108px}.ctd3ringin{width:84px;height:84px}.ctd3pct{font-size:22px}.ctd3kpis{grid-template-columns:1fr}}
@media(max-width:430px){.ctd3{padding-left:10px;padding-right:10px}.ctd3hero{padding:15px}.ctd3name{font-size:29px}.ctd3progress{grid-template-columns:96px minmax(0,1fr);gap:9px}.ctd3ring{width:96px;height:96px}.ctd3ringin{width:74px;height:74px}.ctd3actions{grid-template-columns:1fr 1fr}.ctd3wg{grid-template-columns:1fr}.ctd3wid{font-size:10px}}
@media(prefers-reduced-motion:reduce){.ctd3sk:after{animation:none}}`}</style>
 <div className="ctd3s"><header className="ctd3top"><button className="ctd3back" type="button" onClick={()=>navigate('/work/contractor?view=overview')} aria-label="Back to Contractor Overview">‹</button><div><div className="ctd3k">TEAM DRILL-DOWN</div><div className="ctd3r">Contractor Overview · Operational Detail</div></div></header>
 {loading?<><section className="ctd3state ctd3sk" aria-label="Loading team detail"/><section className="ctd3section"><div className="ctd3state ctd3sk" style={{height:126}}/></section></>:error?<section className="ctd3state" role="alert"><strong>Team detail unavailable</strong><p>{error}</p><button className="ctd3retry" type="button" onClick={()=>void load()}>Retry</button></section>:!rows.length?<section className="ctd3state"><strong>Team not found</strong><p>This team is no longer available in your Contractor workspace.</p><button className="ctd3retry" type="button" onClick={()=>navigate('/work/contractor?view=overview')}>Back to Overview</button></section>:<>
 <section className="ctd3hero"><div className="ctd3id"><div style={{minWidth:0}}><h1 className="ctd3name">{s.name}</h1><div className="ctd3num">TEAM {s.number} · {pcs(s.workers)} {s.workers===1?'WORKER':'WORKERS'}</div></div><div className={`ctd3status ${state==='COMPLETE'?'complete':state==='IN PROGRESS'?'progress':'idle'}`}>{state}</div></div>
 <div className="ctd3progress"><div className="ctd3ring" style={{'--p':s.completion} as CSSProperties}><div className="ctd3ringin"><div><div className="ctd3pct">{Math.round(s.completion)}%</div><div className="ctd3pcap">Complete</div></div></div></div><div className="ctd3kpis"><div className="ctd3kpi"><div className="ctd3lab">Taken</div><div className="ctd3val">{pcs(s.taken)} pcs</div><div className="ctd3sub">{pkr(s.takenAmount)}</div></div><div className="ctd3kpi"><div className="ctd3lab">Completed</div><div className="ctd3val">{pcs(s.done)} pcs</div><div className="ctd3sub">{pkr(s.doneAmount)}</div></div><div className="ctd3kpi"><div className="ctd3lab">Remaining</div><div className="ctd3val">{pcs(s.remaining)} pcs</div><div className="ctd3sub">Never below zero</div></div><div className="ctd3kpi"><div className="ctd3lab">Workers</div><div className="ctd3val">{pcs(s.workers)}</div><div className="ctd3sub">Real team members</div></div></div></div>
 <div className="ctd3actions"><button className="ctd3btn primary" type="button" onClick={()=>navigate(`/work/contractor?view=team-dashboard&team=${encodeURIComponent(String(s.number))}`)}>Your Work</button><button className="ctd3btn" type="button" onClick={()=>navigate(`/work/contractor?view=team-work&team=${encodeURIComponent(String(s.number))}`)}>Team Workspace</button><button className="ctd3btn" type="button" onClick={()=>navigate('/work/contractor?view=overview')}>Personal Overview</button></div></section>
 <section className="ctd3section"><div className="ctd3head"><div className="ctd3title">WORKERS</div><div className="ctd3count">{workers.length} REAL MEMBERS</div></div>{!workers.length?<div className="ctd3state"><strong>No workers yet</strong><p>This team has no current worker members. Add workers from the existing Team Workspace.</p></div>:<div className="ctd3list">{workers.map(w=>{const done=n(w.worker_completed_pieces),share=s.done>0?Math.min(100,Math.max(0,(done/s.done)*100)):0,name=w.worker_display_name||w.worker_username||'Work Social Worker';const entries=n(w.worker_entry_count);return <article className="ctd3worker" key={w.worker_profile_id}><div className="ctd3wh"><div className="ctd3avatar">{w.worker_avatar_url?<img src={w.worker_avatar_url} alt=""/>:initials(name)}</div><div className="ctd3wn"><div className="ctd3wname">{name}</div>{w.worker_username&&<div className="ctd3wuser">@{w.worker_username}</div>}</div>{w.work_id&&<div className="ctd3wid">Worker ID<br/>{w.work_id}</div>}</div><div className="ctd3wg"><div className="ctd3wm"><div className="ctd3lab">Completed output</div><div className="ctd3val">{pcs(done)} pcs</div></div><div className="ctd3wm"><div className="ctd3lab">Active entries</div><div className="ctd3val">{pcs(entries)}</div></div></div><div className="ctd3bar" aria-hidden="true"><div className="ctd3fill" style={{width:`${share}%`}}/></div><div className="ctd3note">{done>0?`${Math.round(share)}% of the team's completed output`:'No active work output recorded yet.'}</div><div className="ctd3truth">Individual completion % and remaining pieces are intentionally not shown because the current real data model does not assign a separate taken-piece baseline to each worker. No estimate is fabricated.</div></article>})}</div>}</section>
 </>}</div></main>;
}
