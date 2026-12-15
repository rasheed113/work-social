import { useEffect, useMemo, useState } from 'react';
import { navigate } from '../../../app/Router';
import { getFinalizedSalaryTotals, getSalaryMonthSummary, getSalaryPolicy } from '../api/salary';
import { listSalaryAllowances } from '../api/salaryAllowances';
import { useWorkerProfile } from '../hooks/useWorkerProfile';
import type { SalaryMonthSummary, SalaryPolicy } from '../types/salary';

type Totals={months:number;base:number;overtime:number;bonus:number;adjustments:number;final:number};
const money=(value:number|string|undefined,currency='PKR')=>`${currency} ${Number(value||0).toLocaleString('en-PK',{maximumFractionDigits:2})}`;
const monthKey=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),1).toISOString().slice(0,10)};
const panel={padding:16,border:'1px solid #E5E7EB',borderRadius:14,background:'#FFFFFF',boxShadow:'0 3px 12px rgba(17,24,39,.05)'};

export function SalaryOverviewPage({profileId}:{profileId:string}){
 const {workerProfile,loading:profileLoading}=useWorkerProfile(profileId);
 const [policy,setPolicy]=useState<SalaryPolicy|null>(null);
 const [summary,setSummary]=useState<SalaryMonthSummary|null>(null);
 const [allowances,setAllowances]=useState<Array<{id:string;allowance_type:string;amount:number|string}>>([]);
 const [totals,setTotals]=useState<Totals>({months:0,base:0,overtime:0,bonus:0,adjustments:0,final:0});
 const [loading,setLoading]=useState(true),[error,setError]=useState('');
 const month=useMemo(monthKey,[]);
 useEffect(()=>{let active=true;(async()=>{setLoading(true);const [p,s,a,g]=await Promise.all([getSalaryPolicy(profileId),getSalaryMonthSummary(month),listSalaryAllowances(profileId),getFinalizedSalaryTotals(profileId)]);if(!active)return;const failure=p.error||s.error||a.error||g.error;if(failure)setError(failure.message);setPolicy(p.data);setSummary(s.data);setAllowances(a.data??[]);setTotals((g.data??[]).reduce((v,row)=>({months:v.months+1,base:v.base+Number(row.base_salary||0),overtime:v.overtime+Number(row.overtime_amount||0),bonus:v.bonus+Number(row.bonus_amount||0),adjustments:v.adjustments+Number(row.adjustments||0),final:v.final+Number(row.final_amount||0)}),{months:0,base:0,overtime:0,bonus:0,adjustments:0,final:0}));setLoading(false)})().catch(e=>{if(active){setError(e instanceof Error?e.message:'Salary overview could not be loaded.');setLoading(false)}});return()=>{active=false}},[profileId,month]);
 const name=workerProfile?.worker_type==='salary_person'?'Salary Person':'Your account';
 const currency=policy?.currency??'PKR';
 const allowanceTotal=allowances.reduce((sum,row)=>sum+Number(row.amount||0),0);
 return <main style={{minHeight:'100dvh',padding:'16px 12px 112px',background:'#F8F9FA',color:'#111827',boxSizing:'border-box'}}><div style={{width:'100%',maxWidth:900,margin:'0 auto',display:'grid',gap:12}}>
  <header style={{...panel,background:'linear-gradient(145deg,#fff,#eff6ff)'}}><div style={{color:'#2563EB',fontSize:9,fontWeight:950,letterSpacing:'.15em'}}>SALARY PERSON · OVERVIEW</div><h1 style={{margin:'6px 0 0',fontSize:'clamp(25px,6vw,34px)'}}>Your Salary Overview</h1><p style={{margin:'6px 0 0',color:'#4B5563',fontSize:12}}>Welcome, {name}. Your salary, attendance, overtime and allowances — separate from Work per Job.</p><div style={{display:'flex',flexWrap:'wrap',gap:8,marginTop:13}}><button type="button" onClick={()=>navigate('/work/team-work')} style={primary}>My Teams</button><button type="button" onClick={()=>navigate('/work/dashboard')} style={secondary}>Salary Dashboard</button><button type="button" onClick={()=>navigate('/work/finance')} style={secondary}>Salary & Payments</button></div></header>
  {profileLoading||loading?<section style={panel} role="status">Loading your actual salary records…</section>:error?<section style={panel} role="alert"><strong>Salary overview could not be fully loaded</strong><p style={{color:'#B91C1C',fontSize:12}}>{error}</p></section>:<>
   <section style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:9}}><Metric label="CURRENT MONTH SALARY" value={money(summary?.final_salary,currency)} detail="Calculated salary summary"/><Metric label="ATTENDANCE" value={`${Number(summary?.attendance_percentage||0).toFixed(1)}%`} detail={`${summary?.present_days??0} present · ${summary?.absent_days??0} absent`}/><Metric label="OVERTIME" value={money(summary?.overtime_amount,currency)} detail={`${Number(summary?.overtime_hours||0)} hours`}/><Metric label="ACTIVE ALLOWANCES" value={money(allowanceTotal,currency)} detail={`${allowances.length} configured allowance records`}/></section>
   <section style={panel}><div style={{fontSize:9,fontWeight:950,color:'#2563EB',letterSpacing:'.12em'}}>CURRENT SALARY CYCLE</div><h2 style={{margin:'6px 0',fontSize:19}}>{policy?.salary_type?policy.salary_type.replace('_',' '):'Salary setup required'}</h2><p style={{margin:0,color:'#4B5563',fontSize:11}}>Base salary {money(summary?.base_salary??policy?.salary_amount,currency)} · Bonus {money(summary?.bonus_amount,currency)} · Adjustments {money(summary?.adjustments,currency)}</p><div style={{display:'flex',flexWrap:'wrap',gap:7,marginTop:12}}><span style={chip}>Present {summary?.present_days??0}</span><span style={chip}>Absent {summary?.absent_days??0}</span><span style={chip}>Leave {summary?.leave_days??0}</span><span style={chip}>Paid days {summary?.paid_days??0}</span></div></section>
   <section style={panel}><div style={{fontSize:9,fontWeight:950,color:'#2563EB',letterSpacing:'.12em'}}>FINALIZED SALARY HISTORY</div><h2 style={{margin:'6px 0',fontSize:24}}>{money(totals.final,currency)}</h2><p style={{margin:0,color:'#6B7280',fontSize:11}}>{totals.months} finalized salary periods · Base {money(totals.base,currency)} · Overtime {money(totals.overtime,currency)} · Bonus {money(totals.bonus,currency)}</p></section>
  </>}
 </div></main>;
}
function Metric({label,value,detail}:{label:string;value:string;detail:string}){return <article style={{...panel,minWidth:0}}><div style={{color:'#6B7280',fontSize:8,fontWeight:900,letterSpacing:'.1em'}}>{label}</div><strong style={{display:'block',marginTop:7,fontSize:'clamp(17px,4vw,24px)',lineHeight:1.15}}>{value}</strong><div style={{marginTop:5,color:'#6B7280',fontSize:9}}>{detail}</div></article>}
const primary={minHeight:40,padding:'0 13px',border:0,borderRadius:9,background:'#2563EB',color:'#fff',fontSize:10,fontWeight:900,cursor:'pointer'};
const secondary={minHeight:40,padding:'0 13px',border:'1px solid #D1D5DB',borderRadius:9,background:'#fff',color:'#1F2937',fontSize:10,fontWeight:900,cursor:'pointer'};
const chip={padding:'6px 8px',border:'1px solid #DBEAFE',borderRadius:999,background:'#EFF6FF',color:'#1D4ED8',fontSize:9,fontWeight:800};
