import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { navigate } from '../../../app/Router';
import { supabase } from '../../../lib/supabase/client';
import { ContractorWorkIntelligence } from '../components/ContractorWorkIntelligence';
import { ContractorTeamWorkerIntelligence } from '../components/ContractorTeamWorkerIntelligence';
import { ContractorOverviewFinanceIntelligence } from '../components/ContractorOverviewFinanceIntelligence';
import { ContractorSmartAttention } from '../components/ContractorOverviewSmartAttention';
import { ContractorCreateTeamWorkflow } from '../components/ContractorCreateTeamWorkflow';
import { ContractorDeleteTeamButton } from '../components/ContractorDeleteTeamButton';

interface Props { profileId: string; }
type Team = { team_id:number; team_number:number; team_name:string; active_workers:number; taken_pieces:number; taken_amount:number; completed_pieces:number; completed_amount:number; remaining_pieces:number };
type Activity = { id:string; item_name:string|null; quantity:number; total:number; occurred_at:string; team_number:number; team_name:string; worker_profile_id:string; worker_display_name:string|null; worker_username:string|null; worker_avatar_url:string|null };
type Payload = { overall:{ taken_pieces:number; taken_amount:number; completed_pieces:number; completed_amount:number; active_workers:number }; teams:Team[]; recent_activity:Activity[] };

const n=(v:unknown)=>Math.max(0,Number(v)||0);
const pcs=(v:unknown)=>n(v).toLocaleString('en-PK',{maximumFractionDigits:0});
const pkr=(v:unknown)=>`PKR ${pcs(v)}`;
const pct=(d:number,t:number)=>t>0?Math.min(100,Math.max(0,d/t*100)):null;
function status(t:Team){if(t.taken_pieces>0&&t.remaining_pieces===0)return{label:'COMPLETE',tone:'complete'}as const;if(t.taken_pieces>0)return{label:'IN PROGRESS',tone:'progress'}as const;return{label:'NO WORK',tone:'idle'}as const}

export function ContractorOverviewPage({profileId}:Props){
 const[payload,setPayload]=useState<Payload|null>(null);const[loading,setLoading]=useState(true);const[error,setError]=useState('');const[deletedTeamName,setDeletedTeamName]=useState('');
 const load=async()=>{setLoading(true);setError('');const r=await supabase.rpc('get_contractor_overview_phase4');if(r.error){console.error('get_contractor_overview_phase4 failed',r.error);setError('We could not load your contractor overview. Please try again.');setLoading(false);return}const x=r.data as Partial<Payload>|null;setPayload({overall:x?.overall??{taken_pieces:0,taken_amount:0,completed_pieces:0,completed_amount:0,active_workers:0},teams:Array.isArray(x?.teams)?x.teams:[],recent_activity:Array.isArray(x?.recent_activity)?x.recent_activity:[]});setLoading(false)};
 useEffect(()=>{void load()},[profileId]);
 useEffect(()=>{if(!deletedTeamName)return;const timer=window.setTimeout(()=>setDeletedTeamName(''),4200);return()=>window.clearTimeout(timer)},[deletedTeamName]);
 const d=useMemo(()=>{const teams=payload?.teams??[];const pending=teams.filter(t=>t.remaining_pieces>0).sort((a,b)=>b.remaining_pieces-a.remaining_pieces||a.team_number-b.team_number);return{priority:pending[0]??null,remainingTeams:pending.length,completedTeams:teams.filter(t=>status(t).label==='COMPLETE').length,inProgressTeams:teams.filter(t=>status(t).label==='IN PROGRESS').length,totalTeams:teams.length}},[payload]);
 const o=payload?.overall;const taken=n(o?.taken_pieces),done=n(o?.completed_pieces),remaining=Math.max(taken-done,0),overallPct=pct(done,taken);const totalTeams=d.totalTeams;const inProgressPct=pct(d.inProgressTeams,totalTeams);const completedPct=pct(d.completedTeams,totalTeams);const activeWorkers=n(o?.active_workers);
 return <main className="co5-page"><style>{styles}</style><div className="co5-shell">
  {deletedTeamName?<div className="co5-delete-success" role="status"><div className="co5-delete-success-icon">✓</div><div><strong>Team deleted successfully</strong><span>{deletedTeamName} has been permanently removed.</span></div><button type="button" aria-label="Dismiss" onClick={()=>setDeletedTeamName('')}>×</button></div>:null}
  <header className="co5-top"><div><div className="co5-brand">WORK SOCIAL</div><div className="co5-context">CONTRACTOR · OPERATIONAL COMMAND CENTER</div></div><div className="co5-top-actions"><button className="co5-settings" type="button" onClick={()=>navigate('/work/contractor?view=dashboard')}>Personal Dashboard</button><button className="co5-create-team" type="button" onClick={()=>window.dispatchEvent(new Event('work-social:create-team'))}>＋ Create Team</button><button className="co5-settings" type="button" onClick={()=>document.getElementById('contractor-team-operations')?.scrollIntoView({behavior:'smooth',block:'start'})}>My Teams</button></div></header>
  <ContractorCreateTeamWorkflow profileId={profileId}/>
  {loading?<><div className="co5-card co5-skeleton"/><div className="co5-card co5-skeleton"/></>:error?<section className="co5-card co5-empty"><strong>Overview unavailable</strong><p>{error}</p><button className="co5-retry" type="button" onClick={()=>void load()}>Retry</button></section>:<>
   <section className="co5-hero"><div className="co5-kicker">CONTRACTOR OVERVIEW</div><h1>Work, in one view.</h1><p>See what remains, where it sits, how work is moving, and which teams are producing real output.</p><div className="co5-progress"><div className="co5-ring" style={{'--p':overallPct??0} as CSSProperties}><div><strong>{overallPct===null?'—':`${overallPct.toFixed(0)}%`}</strong><span>overall complete</span></div></div><div className="co5-kpis"><div><span>TAKEN</span><strong>{pcs(taken)} pcs</strong><small>{pkr(o?.taken_amount)}</small></div><div><span>COMPLETED</span><strong>{pcs(done)} pcs</strong><small>{pkr(o?.completed_amount)}</small></div><div className="co5-remaining">{taken>0?<><span>REMAINING WORK</span><strong>{pcs(remaining)}</strong><small>pieces remaining</small><b>OPEN</b></>:<span className="co5-remaining-empty">No taken work baseline is available yet.</span>}</div></div></div></section>
   <section className="co5-section"><ContractorSmartAttention remainingPieces={remaining} priorityTeamName={d.priority?.team_name??null} priorityTeamNumber={d.priority?.team_number??null} remainingTeams={d.remainingTeams} inProgressTeams={d.inProgressTeams} totalTeams={totalTeams} activeWorkers={activeWorkers}/></section>
   <section className="co5-section"><ContractorWorkIntelligence remainingPieces={remaining}/></section>
   <section className="co5-section"><div className="co5-section-head"><span>OPERATIONAL SUMMARY</span></div><div className="co5-summary"><article><span>TEAMS IN PROGRESS</span><strong>{d.inProgressTeams} / {totalTeams}</strong><b style={{width:`${inProgressPct??0}%`}}/><small>{inProgressPct===null?'NO TEAMS':`${inProgressPct.toFixed(0)}% active`}</small></article><article><span>COMPLETED TEAMS</span><strong>{d.completedTeams} / {totalTeams}</strong><b className="green" style={{width:`${completedPct??0}%`}}/><small>{completedPct===null?'NO TEAMS':`${completedPct.toFixed(0)}% complete`}</small></article><article><span>TEAM WORKERS</span><strong>{activeWorkers}</strong><small>{activeWorkers===0?'NONE ACTIVE':'CURRENT TEAM MEMBERS'}</small></article></div></section>
   <section className="co5-section"><ContractorTeamWorkerIntelligence/></section>
   <section className="co5-section"><ContractorOverviewFinanceIntelligence/></section>
   <section className="co5-section"><div className="co5-section-head"><span>NEEDS ATTENTION</span><small>{d.remainingTeams} {d.remainingTeams===1?'TEAM':'TEAMS'} WITH REMAINING WORK</small></div>{d.priority?<div className="co5-card co5-priority"><div><b>PRIORITY TEAM</b><strong>{d.priority.team_name}</strong><small>Team {d.priority.team_number} · {pcs(d.priority.remaining_pieces)} pcs remaining</small></div><button type="button" onClick={()=>navigate(`/work/contractor?view=team&team=${d.priority!.team_number}`)}>View Team</button></div>:<div className="co5-card co5-empty"><strong>No pending team work</strong><p>All teams with a taken-work baseline are complete, or there is no remaining team work to prioritize.</p></div>}</section>
   <section className="co5-section" id="contractor-team-operations"><div className="co5-section-head"><span>TEAM OPERATIONS</span><small>{totalTeams} {totalTeams===1?'TEAM':'TEAMS'}</small></div>{totalTeams?<div className="co5-team-list">{payload!.teams.map(team=>{const s=status(team),percent=pct(team.completed_pieces,team.taken_pieces);return <article className="co5-card co5-team" key={team.team_id}><div className="co5-team-head"><div><strong>{team.team_name}</strong><small>Team {team.team_number}</small></div><span>{n(team.active_workers)} workers · {s.label}</span></div><div className="co5-team-metrics"><div><span>TAKEN</span><strong>{pcs(team.taken_pieces)}</strong></div><div><span>COMPLETED</span><strong>{pcs(team.completed_pieces)}</strong></div></div>{percent!==null?<><div className="co5-bar"><b style={{width:`${percent}%`}}/></div><small>{percent.toFixed(0)}% complete · {pcs(team.remaining_pieces)} pcs remaining</small></>:<small>No contractor-side taken baseline for this team.</small>}<div className="co5-actions"><button type="button" onClick={()=>navigate(`/work/contractor?view=team-dashboard&team=${team.team_number}`)}>Your Work</button><button type="button" onClick={()=>navigate(`/work/contractor?view=team-work&team=${team.team_number}`)}>Team Workspace</button>{n(team.active_workers)===0?<ContractorDeleteTeamButton teamId={team.team_id} teamName={team.team_name} onDeleted={()=>{setDeletedTeamName(team.team_name);void load()}}/>:null}</div></article>})}</div>:<div className="co5-card co5-empty"><strong>No teams yet</strong><p>Your contractor account does not have an owned team to operate yet.</p></div>}</section>
  </>}
 </div></main>;
}

const styles=`
.co5-page{min-height:100dvh;padding:16px 12px 32px;box-sizing:border-box;color:#111827;background:#FFFFFF}
.co5-shell{width:min(900px,100%);margin:0 auto;display:flex;flex-direction:column}
.co5-shell>.co5-delete-success{order:0}.co5-shell>.co5-top{order:1}.co5-shell>.co5-hero{order:3}.co5-shell>.co5-section{order:4}.co5-shell>.co5-section:has(.codpr){display:contents}.co5-shell>.co5-section:has(.codpr)>.codpr{order:2}.co5-shell>.co5-section:has(.codpr)>.cosa{order:4}
.co5-delete-success{position:relative;display:flex;align-items:center;gap:11px;margin:0 0 12px;padding:12px 42px 12px 12px;border:1px solid #A7F3D0;border-radius:12px;background:#ECFDF5;box-shadow:0 2px 8px rgba(17,24,39,.04);animation:co5-success-in .24s ease-out}
.co5-delete-success-icon{width:30px;height:30px;flex:0 0 30px;display:grid;place-items:center;border-radius:50%;background:#059669;color:#FFFFFF;font-size:17px;font-weight:950}
.co5-delete-success strong{display:block;font-size:11px;color:#065F46;font-weight:900}.co5-delete-success span{display:block;margin-top:2px;font-size:10px;color:#047857;font-size:11px;font-weight:700}
.co5-delete-success>button{position:absolute;right:9px;top:9px;width:25px;height:25px;border:0;border-radius:8px;background:#D1FAE5;color:#065F46;font-size:16px;line-height:1;cursor:pointer}
@keyframes co5-success-in{from{opacity:0;transform:translateY(-5px)}to{opacity:1;transform:translateY(0)}}
.co5-top{display:flex;flex-direction:column;align-items:stretch;gap:10px;margin-bottom:12px}.co5-top-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch;gap:8px;width:100%}
.co5-brand{font-size:12px;font-weight:950;letter-spacing:.12em;color:#111827}.co5-context,.co5-section-head small{font-size:10px;color:#4B5563;font-weight:800}.co5-context{margin-top:3px}
.co5-settings,.co5-actions button,.co5-priority button,.co5-retry{font:inherit;cursor:pointer}
.co5-create-team{font:inherit;cursor:pointer;min-height:38px;padding:0 13px;border-radius:8px;border:1px solid #2563EB;background:#2563EB;color:#FFFFFF;font-size:11px;font-weight:850;box-shadow:0 2px 5px rgba(37,99,235,.12);transition:background .18s ease,border-color .18s ease,transform .18s ease}
.co5-create-team:hover{background:#1D4ED8;border-color:#1D4ED8;transform:translateY(-1px)}
.co5-settings{min-height:38px;padding:0 13px;border-radius:8px;border:1px solid #E5E7EB;background:#FFFFFF;color:#374151;font-size:11px;font-weight:850;box-shadow:0 1px 3px rgba(17,24,39,.04)}
.co5-settings:hover{background:#F8F9FA;border-color:#D1D5DB}
.co5-top-actions .co5-settings{background:#2563EB;border-color:#2563EB;color:#FFFFFF;box-shadow:0 2px 5px rgba(37,99,235,.12)}
.co5-top-actions .co5-settings:hover{background:#1D4ED8;border-color:#1D4ED8;color:#FFFFFF;transform:translateY(-1px)}
.co5-card,.co5-hero{border:1px solid #E5E7EB;box-shadow:0 2px 8px rgba(17,24,39,.045)}
.co5-hero{position:relative;overflow:hidden;padding:12px 14px;border-radius:12px;background:#FFFFFF}
.co5-kicker,.co5-section-head>span{font-size:10px;font-weight:900;letter-spacing:.12em;color:#2563EB}
.co5-hero h1{margin:3px 0 0;font-size:clamp(23px,6vw,32px);line-height:1.05;letter-spacing:-.045em;font-weight:900;color:#111827}
.co5-hero>p{max-width:650px;margin:5px 0 0;color:#374151;font-size:12px;line-height:1.5}
.co5-progress{display:grid;grid-template-columns:110px 1fr;gap:12px;align-items:center;margin-top:10px;padding:8px;border-radius:8px;background:#F8F9FA;border:1px solid #E5E7EB}
.co5-ring{width:104px;height:104px;margin:auto;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#2563EB calc(var(--p)*1%),#E5E7EB 0);box-shadow:inset 0 0 0 1px rgba(17,24,39,.04)}
.co5-ring>div{width:78px;height:78px;border-radius:50%;display:grid;place-items:center;text-align:center;background:#FFFFFF;border:1px solid #E5E7EB}
.co5-ring strong{font-size:21px;color:#111827}.co5-ring span{font-size:10px;color:#4B5563;font-weight:800}
.co5-kpis{display:grid;grid-template-columns:1fr 1fr;gap:7px}.co5-kpis>div:not(.co5-remaining){padding:8px;border-radius:8px;background:#FFFFFF;border:1px solid #E5E7EB}
.co5-kpis span,.co5-team-metrics span{display:block;font-size:10px;color:#4B5563;font-weight:900;letter-spacing:.08em}
.co5-kpis strong{display:block;margin-top:3px;font-size:13px;font-weight:900;color:#111827}.co5-kpis small{display:block;margin-top:2px;font-size:10px;color:#4B5563;font-weight:700}
.co5-remaining{position:relative;grid-column:1/-1;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:4px 8px;min-height:46px;padding:7px 9px;border-radius:8px;background:#FFFBEB;border:1px solid #FDE68A;overflow:hidden}
.co5-remaining:before{content:none}.co5-remaining>span{position:relative;grid-column:1/-1;font-size:10px;color:#78350F;font-weight:900;letter-spacing:.1em}
.co5-remaining strong{position:relative;margin:0;font-size:20px;line-height:1;color:#78350F;letter-spacing:-.03em}.co5-remaining small{position:relative;margin:0;font-size:10px;color:#78350F;font-weight:800}
.co5-remaining b{position:relative;justify-self:end;padding:4px 6px;border-radius:999px;background:#FEF3C7;border:1px solid #FDE68A;color:#92400E;font-size:10px;font-weight:900;letter-spacing:.08em}
.co5-remaining-empty{grid-column:1/-1;color:#92400E;font-size:10px;font-weight:850;letter-spacing:0!important}
.co5-section{margin-top:14px}.co5-section-head{display:flex;justify-content:space-between;align-items:end;gap:8px;margin:0 3px 9px}
.co5-summary{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}.co5-summary article{padding:13px;border-radius:12px;background:#FFFFFF;border:1px solid #E5E7EB;box-shadow:0 2px 8px rgba(17,24,39,.04)}
.co5-summary span{display:block;font-size:10px;color:#4B5563;font-weight:900;letter-spacing:.08em}.co5-summary strong{display:block;margin-top:5px;font-size:23px;color:#111827}
.co5-summary b{display:block;height:5px;margin-top:10px;border-radius:99px;background:#2563EB}.co5-summary b.green{background:#059669}
.co5-summary small{display:block;margin-top:6px;font-size:10px;color:#374151;font-weight:800}
.co5-priority{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:14px;border-radius:12px;background:#EFF6FF;border:1px solid #BFDBFE}
.co5-priority b{display:block;font-size:10px;letter-spacing:.1em;color:#1D4ED8}.co5-priority strong{display:block;margin-top:5px;font-size:18px;color:#111827}.co5-priority small{display:block;margin-top:3px;color:#374151;font-size:10px}
.co5-priority button{min-height:39px;padding:0 12px;border:1px solid #2563EB;border-radius:8px;background:#2563EB;color:#FFFFFF;font-size:11px;font-weight:900}.co5-priority button:hover{background:#1D4ED8}
.co5-team-list{display:grid;gap:8px}.co5-team{padding:13px;border-radius:12px;background:#FFFFFF}
.co5-team-head{display:flex;justify-content:space-between;gap:8px}.co5-team-head strong{display:block;font-size:15px;color:#111827}.co5-team-head small{display:block;margin-top:2px;color:#4B5563;font-size:10px}.co5-team-head>span{font-size:10px;color:#374151;font-weight:850;text-align:right}
.co5-team-metrics{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:10px}.co5-team-metrics>div{padding:9px;border-radius:8px;background:#F8F9FA;border:1px solid #E5E7EB}.co5-team-metrics strong{display:block;margin-top:3px;font-size:12px;color:#111827}
.co5-bar{height:7px;margin-top:9px;border-radius:99px;background:#E5E7EB;overflow:hidden}.co5-bar b{display:block;height:100%;border-radius:inherit;background:#2563EB}
.co5-team>small{display:block;margin-top:5px;font-size:10px;color:#374151}
.co5-actions{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:10px}.co5-actions button{min-height:39px;border-radius:8px;border:1px solid #E5E7EB;background:#FFFFFF;color:#374151;font-size:10px;font-weight:850}
.co5-actions button:hover{background:#F8F9FA;border-color:#D1D5DB}.co5-actions button:first-child{border-color:#2563EB;background:#2563EB;color:#FFFFFF}.co5-actions button:first-child:hover{background:#1D4ED8}
.co5-empty{padding:22px 18px;text-align:center;border-radius:12px;background:#F8F9FA;border:1px solid #E5E7EB}
.co5-empty strong{font-size:14px;color:#111827}.co5-empty p{margin:6px auto 0;max-width:500px;color:#374151;font-size:11px;line-height:1.5}
.co5-retry{margin-top:10px;min-height:37px;padding:0 14px;border:1px solid #2563EB;border-radius:8px;background:#2563EB;color:#FFFFFF;font-size:10px;font-weight:900}.co5-retry:hover{background:#1D4ED8}
.co5-skeleton{height:170px;border-radius:12px;background:linear-gradient(90deg,#F8F9FA 0%,#FFFFFF 50%,#F8F9FA 100%);border:1px solid #E5E7EB;animation:co5-shimmer 1.6s ease-in-out infinite}
@keyframes co5-shimmer{50%{opacity:.65}}
@media(max-width:700px){.co5-progress{grid-template-columns:92px 1fr;gap:9px}.co5-ring{width:88px;height:88px}.co5-ring>div{width:68px;height:68px}.co5-ring strong{font-size:19px}.co5-summary{grid-template-columns:1fr 1fr}.co5-summary article:last-child{grid-column:1/-1}}
@media(max-width:520px){.co5-top{align-items:stretch}.co5-top-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));min-width:0;gap:6px}.co5-create-team,.co5-settings{width:100%;min-width:0;padding:0 5px;font-size:10px;white-space:normal;line-height:1.2}.co5-progress{grid-template-columns:92px 1fr;gap:8px;margin-top:8px;padding:7px}.co5-kpis{grid-template-columns:1fr 1fr;gap:6px}.co5-kpis>div:not(.co5-remaining){padding:7px}.co5-kpis strong{font-size:12px}.co5-remaining{grid-column:1/-1}.co5-summary{grid-template-columns:1fr}.co5-summary article:last-child{grid-column:auto}.co5-priority{align-items:stretch;flex-direction:column}.co5-priority button{width:100%}}
@media(prefers-reduced-motion:reduce){.co5-skeleton,.co5-delete-success{animation:none}.co5-create-team{transition:none}.co5-ring{transition:none}}
/* Readable mobile typography for the detailed Contractor Overview. */
.co5-delete-success span{font-size:10px}
.co5-context,.co5-section-head small{font-size:10px}
.co5-create-team,.co5-settings{font-size:11px}
.co5-kicker,.co5-section-head>span{font-size:10px}
.co5-hero>p{font-size:12px}
.co5-ring span{font-size:10px}
.co5-kpis span,.co5-team-metrics span{font-size:10px}
.co5-kpis small{font-size:10px}
.co5-remaining>span{font-size:10px}
.co5-remaining small{font-size:10px}
.co5-remaining b{font-size:10px}
.co5-remaining-empty{font-size:10px}
.co5-summary span{font-size:10px}
.co5-summary small{font-size:10px}
.co5-priority b{font-size:10px}
.co5-priority small{font-size:10px}
.co5-priority button{font-size:10px}
.co5-team-head small,.co5-team-head>span{font-size:10px}
.co5-team>small{font-size:10px}
.co5-actions button,.co5-retry{font-size:10px}
.co5-empty p{font-size:11px}


/* Final readable type scale: every card label/body/action stays legible on mobile. */
.co5-context,.co5-section-head small,.co5-kicker,.co5-section-head>span,
.co5-kpis span,.co5-team-metrics span,.co5-remaining>span,.co5-remaining b,
.co5-summary span,.co5-priority b,.co5-team-head small,.co5-team-head>span{font-size:11px!important;line-height:1.35}
.co5-hero>p,.co5-kpis small,.co5-remaining small,.co5-summary small,
.co5-priority small,.co5-team>small,.co5-empty p,.co5-delete-success span{font-size:12px!important;line-height:1.5}
.co5-create-team,.co5-settings,.co5-priority button,.co5-actions button,.co5-retry{font-size:12px!important}
.co5-ring span{font-size:11px!important}
.co5-kpis strong,.co5-team-metrics strong{font-size:14px!important}
.co5-remaining strong{font-size:21px!important}
.co5-team-head strong{font-size:16px!important}
.co5-team-metrics span{letter-spacing:.02em!important}
@media(max-width:520px){.co5-kpis span,.co5-team-metrics span,.co5-summary span,.co5-priority b{font-size:10px!important}.co5-kpis small,.co5-summary small,.co5-team>small,.co5-hero>p{font-size:12px!important}}

/* Light Glass 2027 — contractor overview and nested intelligence surfaces. */
.co5-page{padding:12px 10px 36px!important;background:radial-gradient(ellipse at 8% 0%,rgba(34,211,238,.11),transparent 34%),radial-gradient(ellipse at 96% 10%,rgba(37,99,235,.09),transparent 32%),linear-gradient(180deg,#f8fbff 0%,#f4f7fb 55%,#f8fafc 100%)!important;color:#111827!important}
.co5-shell{max-width:980px!important;gap:0}
.co5-top{padding:13px 15px;border:1px solid rgba(148,163,184,.22);border-radius:18px;background:linear-gradient(145deg,rgba(255,255,255,.96),rgba(243,249,255,.92));box-shadow:0 1px 0 #fff inset,0 10px 24px rgba(37,99,235,.055)}
.co5-brand{font-size:14px!important;letter-spacing:.09em!important}.co5-context{color:#64748b!important;letter-spacing:.08em}
.co5-top-actions{gap:7px!important}
.co5-settings,.co5-create-team,.co5-priority button,.co5-actions button,.co5-retry{min-height:42px!important;border-radius:11px!important;box-shadow:0 1px 0 #fff inset,0 4px 10px rgba(15,23,42,.055)!important;transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease!important}
.co5-settings{background:linear-gradient(145deg,#fff,#f2f7ff)!important;border-color:rgba(148,163,184,.28)!important;color:#1e293b!important}
.co5-top-actions .co5-settings{background:linear-gradient(135deg,#2563eb,#1d4ed8)!important;border-color:#2563eb!important;color:#fff!important}
.co5-create-team,.co5-priority button,.co5-actions button:first-child,.co5-retry{background:linear-gradient(135deg,#2563eb,#1d4ed8)!important;border-color:#2563eb!important;color:#fff!important}
.co5-settings:hover,.co5-create-team:hover,.co5-priority button:hover,.co5-actions button:hover,.co5-retry:hover{transform:translateY(-1px)!important;box-shadow:0 7px 15px rgba(37,99,235,.1)!important}
.co5-hero,.co5-card,.co5-summary article{position:relative;overflow:hidden;border:1px solid rgba(148,163,184,.22)!important;border-radius:18px!important;background:linear-gradient(145deg,rgba(255,255,255,.97),rgba(246,250,255,.94))!important;box-shadow:0 1px 0 #fff inset,0 8px 22px rgba(15,23,42,.045),0 14px 28px rgba(37,99,235,.035)!important}
.co5-hero:before,.co5-card:before{content:"";position:absolute;inset:0 0 auto;height:2px;background:linear-gradient(90deg,transparent,rgba(37,99,235,.36),rgba(0,229,255,.5),transparent);pointer-events:none}
.co5-hero{padding:18px!important;background:linear-gradient(145deg,rgba(255,255,255,.98),rgba(239,248,255,.95) 62%,rgba(245,243,255,.9))!important}
.co5-kicker,.co5-section-head>span{color:#0e7490!important;letter-spacing:.14em!important}
.co5-hero h1{font-size:clamp(28px,6vw,42px)!important;letter-spacing:-.055em!important}
.co5-hero>p{color:#526176!important;font-size:13px!important}
.co5-progress{grid-template-columns:120px 1fr!important;gap:14px!important;padding:12px!important;border-radius:15px!important;border:1px solid rgba(148,163,184,.2)!important;background:linear-gradient(145deg,rgba(255,255,255,.86),rgba(239,246,255,.72))!important;box-shadow:inset 0 1px 0 #fff!important}
.co5-ring{background:conic-gradient(#2563eb calc(var(--p)*1%),#dbeafe 0)!important;filter:drop-shadow(0 7px 12px rgba(37,99,235,.12))}
.co5-ring>div{background:linear-gradient(145deg,#fff,#f3f8ff)!important;border-color:rgba(37,99,235,.16)!important}
.co5-ring strong{color:#1d4ed8!important}
.co5-kpis>div:not(.co5-remaining),.co5-team-metrics>div{border:1px solid rgba(148,163,184,.2)!important;border-radius:12px!important;background:linear-gradient(145deg,#fff,#f4f8ff)!important;box-shadow:inset 0 1px 0 #fff,0 3px 8px rgba(15,23,42,.03)!important}
.co5-kpis span,.co5-team-metrics span,.co5-section-head small{color:#64748b!important}
.co5-kpis strong,.co5-team-metrics strong,.co5-summary strong{color:#111827!important}
.co5-kpis small,.co5-summary small,.co5-team>small,.co5-empty p{color:#64748b!important}
.co5-remaining{background:linear-gradient(100deg,#fff7ed,#fffbeb)!important;border-color:rgba(245,158,11,.24)!important}
.co5-section{margin-top:17px!important}
.co5-section-head{margin:0 3px 10px!important}
.co5-summary{gap:9px!important}
.co5-summary article{padding:14px!important}
.co5-summary b{background:linear-gradient(90deg,#2563eb,#06b6d4)!important}
.co5-summary b.green{background:linear-gradient(90deg,#059669,#34d399)!important}
.co5-priority{background:linear-gradient(145deg,#eff6ff,#f0fdfa)!important;border-color:rgba(37,99,235,.18)!important}
.co5-priority b{color:#0e7490!important}
.co5-priority small{color:#64748b!important}
.co5-team{padding:15px!important}
.co5-team-head strong{color:#111827!important}
.co5-team-head small,.co5-team-head>span{color:#64748b!important}
.co5-team-metrics{gap:8px!important}
.co5-bar{background:#e2e8f0!important}
.co5-bar b{background:linear-gradient(90deg,#2563eb,#06b6d4)!important}
.co5-actions button{background:linear-gradient(145deg,#fff,#f2f7ff)!important;border-color:rgba(148,163,184,.25)!important;color:#1e293b!important}
.co5-empty{background:linear-gradient(145deg,#fff,#f5f9ff)!important}
.co5-skeleton{border-radius:18px!important;background:linear-gradient(90deg,#f1f5f9 0%,#fff 50%,#eff6ff 100%)!important}
.co5-delete-success{border-radius:14px!important;box-shadow:0 8px 18px rgba(5,150,105,.08)!important}
.co5-page .wsi,.co5-page .ctwi{border:1px solid rgba(148,163,184,.22)!important;border-radius:19px!important;background:linear-gradient(145deg,rgba(255,255,255,.97),rgba(243,249,255,.94))!important;color:#111827!important;box-shadow:0 1px 0 #fff inset,0 8px 22px rgba(15,23,42,.045),0 14px 28px rgba(37,99,235,.035)!important}
.co5-page .wsi-title,.co5-page .ctwi-title{color:#111827!important}
.co5-page .wsi-kicker,.co5-page .ctwi-kicker{color:#0e7490!important}
.co5-page .wsi-stage{background:linear-gradient(145deg,#f8fbff,#eef6ff)!important;border-color:rgba(148,163,184,.2)!important}
.co5-page .wsi-signal,.co5-page .ctwi-metrics>div{background:linear-gradient(145deg,#fff,#f3f8ff)!important;border-color:rgba(148,163,184,.22)!important}
.co5-page .ctwi-team{background:linear-gradient(145deg,#fff,#f4f8ff)!important;border-color:rgba(148,163,184,.24)!important}
.co5-page .ctwi-output{background:linear-gradient(145deg,#eff6ff,#f0fdfa)!important;border-color:rgba(37,99,235,.14)!important}
.co5-page .ctwi-output-value,.co5-page .ctwi-team-name{color:#111827!important}
.co5-page .cofi{color:#111827!important;background:linear-gradient(145deg,rgba(255,255,255,.98),rgba(239,248,255,.95) 60%,rgba(245,243,255,.92))!important;border:1px solid rgba(148,163,184,.23)!important;border-radius:19px!important;box-shadow:0 1px 0 #fff inset,0 9px 24px rgba(37,99,235,.06)!important}
.co5-page .cofi h2,.co5-page .cofi .cofi-core-value strong{color:#111827!important;text-shadow:none!important}
.co5-page .cofi-head p,.co5-page .cofi-primary strong,.co5-page .cofi-node strong{color:#334155!important}
.co5-page .cofi-eyebrow,.co5-page .cofi-core-value span,.co5-page .cofi-coverage-label{color:#0e7490!important}
.co5-page .cofi-state{background:rgba(255,255,255,.82)!important;color:#334155!important;border-color:rgba(148,163,184,.24)!important}
.co5-page .cofi-command{background:linear-gradient(145deg,rgba(255,255,255,.84),rgba(239,246,255,.75))!important;border-color:rgba(148,163,184,.2)!important;box-shadow:inset 0 1px 0 #fff,0 6px 15px rgba(15,23,42,.035)!important}
.co5-page .cofi-shadow{background:rgba(37,99,235,.1)!important}
.co5-page .cofi-ring.ring-back{border-color:rgba(37,99,235,.16)!important;box-shadow:0 8px 18px rgba(37,99,235,.06)!important}
.co5-page .cofi-ring.ring-track{border-color:#dbeafe!important}
.co5-page .cofi-ring.ring-progress{border-top-color:#06b6d4!important;border-right-color:#2563eb!important}
.co5-page .cofi-chamber{background:radial-gradient(circle at 30% 20%,#fff,#e0f2fe 55%,#dbeafe 100%)!important;border-color:rgba(37,99,235,.2)!important;box-shadow:inset 0 3px 10px rgba(255,255,255,.9),0 10px 20px rgba(37,99,235,.09)!important}
.co5-page .cofi-core-value strong{color:#1d4ed8!important}
.co5-page .cofi-primary,.co5-page .cofi-node{background:linear-gradient(145deg,#fff,#f2f7ff)!important;border-color:rgba(148,163,184,.2)!important;box-shadow:inset 0 1px 0 #fff,0 4px 10px rgba(15,23,42,.035)!important}
.co5-page .cofi-primary span,.co5-page .cofi-node span,.co5-page .cofi-secondary,.co5-page .cofi-source{color:#64748b!important}
.co5-page .cofi-node b{background:#e0f2fe!important;color:#0e7490!important}
.co5-page .cofi-marker{background:rgba(255,255,255,.9)!important;color:#64748b!important;border-color:rgba(148,163,184,.24)!important}
.co5-page .cofi-bottom{border-color:rgba(148,163,184,.2)!important}
.co5-page .cosa{color:#111827!important;background:linear-gradient(145deg,rgba(255,255,255,.98),rgba(239,248,255,.95) 58%,rgba(245,243,255,.92))!important;border:1px solid rgba(148,163,184,.23)!important;border-radius:19px!important;box-shadow:0 1px 0 #fff inset,0 9px 24px rgba(37,99,235,.055)!important}
.co5-page .cosa h2{color:#111827!important}
.co5-page .cosa-kicker{color:#0e7490!important}
.co5-page .cosa-head p,.co5-page .cosa-primary-copy p,.co5-page .cosa-node p,.co5-page .cosa-node small,.co5-page .cosa-foot{color:#64748b!important}
.co5-page .cosa-count,.co5-page .cosa-primary,.co5-page .cosa-node{background:linear-gradient(145deg,#fff,#f2f7ff)!important;border-color:rgba(148,163,184,.22)!important;color:#334155!important;box-shadow:inset 0 1px 0 #fff,0 5px 13px rgba(15,23,42,.04)!important}
.co5-page .cosa-primary-copy>span{color:#0e7490!important}
.co5-page .cosa-primary-copy strong,.co5-page .cosa-node strong{color:#1e293b!important}
.co5-page .cosa-orb{background:radial-gradient(circle at 30% 20%,#fff,#dbeafe 100%)!important;border-color:rgba(37,99,235,.2)!important;box-shadow:0 6px 14px rgba(37,99,235,.08)!important}
.co5-page .cosa-orb span{color:#0e7490!important}
.co5-page .cosa-node-icon{background:#e0f2fe!important;color:#0e7490!important}
.co5-page .cosa-primary button{background:linear-gradient(135deg,#2563eb,#1d4ed8)!important;color:#fff!important;border-color:#2563eb!important}
.co5-page .cosa-foot{border-color:rgba(148,163,184,.2)!important}
.co5-page .ctw-overlay{background:rgba(15,23,42,.38)!important;backdrop-filter:blur(8px)!important}
.co5-page .ctw-modal{background:linear-gradient(145deg,#fff,#f3f8ff)!important;color:#111827!important;border:1px solid rgba(148,163,184,.25)!important;border-radius:20px!important;box-shadow:0 24px 70px rgba(15,23,42,.2)!important}
.co5-page .ctw-modal input,.co5-page .ctw-modal textarea{background:#fff!important;color:#111827!important;border-color:#dbe3ef!important}
.co5-page button:focus-visible{outline:3px solid rgba(8,145,178,.28)!important;outline-offset:2px}
@media(max-width:700px){.co5-progress{grid-template-columns:96px 1fr!important;gap:9px!important}.co5-ring{width:90px!important;height:90px!important}.co5-ring>div{width:70px!important;height:70px!important}}
@media(max-width:520px){.co5-top-actions{gap:6px!important}.co5-settings,.co5-create-team{font-size:10px!important;padding:0 5px!important}.co5-hero{padding:14px!important}.co5-progress{grid-template-columns:1fr!important}.co5-ring{margin:2px auto 8px!important}.co5-kpis{grid-template-columns:1fr 1fr!important}.co5-summary{grid-template-columns:1fr 1fr!important}.co5-summary article:last-child{grid-column:1/-1}.co5-priority{flex-direction:column!important}.co5-priority button{width:100%!important}}
@media(prefers-reduced-motion:reduce){.co5-page *,.co5-page *:before,.co5-page *:after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}

`;
