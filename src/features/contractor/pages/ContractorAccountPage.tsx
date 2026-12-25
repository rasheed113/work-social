import { WorkSocialPremiumLoader } from '../../../app/components/WorkSocialPremiumLoader';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { ContractorExplorePage } from './ContractorExplorePage';
import { navigate } from '../../../app/Router';
import { supabase } from '../../../lib/supabase/client';
import { AccountModeSwitchCard } from '../../account/components/AccountModeSwitchCard';
import { saveAccountMode, setLastAccountMode } from '../../account/accountModePersistence';
import { ContractorTeamDashboardPage } from './ContractorTeamDashboardPage';
import { ContractorTrashPage } from './ContractorTrashPage';
import { ContractorAddMembersWorkflow } from '../components/ContractorAddMembersWorkflow';
import { ContractorTeamPage } from './ContractorTeamPage';
import { ContractorTeamSettingsPage } from './ContractorTeamSettingsPage';
import { ContractorOverviewPage } from './ContractorOverviewPage';
import { ContractorTeamFinancePage } from './ContractorTeamFinancePage';

type Profile={id:string;display_name:string|null;username:string|null;avatar_url:string|null};
type ContractorAccount={profile_id:string;contractor_id:string;is_commission_based:boolean;work_types:string[];works_with:string[];business_name:string|null};
type ContractorTeamOption={team_id:number;team_number:number;team_name:string;active_workers:number};
const WORK_TYPES=['Manufacturing / Production','Stitching / Garments','Packaging','Construction','Services','Other'] as const;
const WORKS_WITH=['Workers','Teams'] as const;
const shell={width:'100%',maxWidth:760,minHeight:'100%',margin:'0 auto',padding:'18px 12px 104px',boxSizing:'border-box' as const,background:'#FFFFFF'};
const card={padding:16,border:'1px solid #E5E7EB',borderRadius:12,background:'#FFFFFF',color:'#111827',fontFamily:"'Poppins',sans-serif",boxShadow:'0 2px 8px rgba(17,24,39,.045)'};
const input={width:'100%',minHeight:44,padding:'0 12px',boxSizing:'border-box' as const,border:'1px solid #E5E7EB',borderRadius:8,background:'#FFFFFF',color:'#111827',font:"inherit",fontFamily:"'Poppins',sans-serif",outline:'none'};
function initials(name:string){const v=name.trim();return v?v.split(/\s+/).slice(0,2).map(x=>x.charAt(0)).join('').toUpperCase():'C'}
export function ContractorAccountPage({initialView}:{initialView?:string}={}){
 const [profile,setProfile]=useState<Profile|null>(null),[account,setAccount]=useState<ContractorAccount|null>(null),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState(false),[commissionBased,setCommissionBased]=useState<boolean|null>(null),[workTypes,setWorkTypes]=useState<string[]>([]),[worksWith,setWorksWith]=useState<string[]>([]),[businessName,setBusinessName]=useState('');
 const [teamMemberPanel,setTeamMemberPanel]=useState<'add'|'members'|null>(()=>{const section=new URLSearchParams(window.location.search).get('section');return section==='members'?'members':section==='add-members'?'add':null});
 const [settingsTeams,setSettingsTeams]=useState<ContractorTeamOption[]>([]),[settingsTeamsLoading,setSettingsTeamsLoading]=useState(false),[settingsTeamsError,setSettingsTeamsError]=useState(''),[settingsTeamsRetry,setSettingsTeamsRetry]=useState(0);
 const query=new URLSearchParams(window.location.search);const view=initialView??query.get('view');const teamNumber=query.get('team');const section=query.get('section');const editing=view==='setup'&&!account;const accountSetupExpanded=section==='setup';const teamSettingsExpanded=section==='team-settings';
 useEffect(()=>{setTeamMemberPanel(section==='members'?'members':section==='add-members'?'add':null)},[section,view,teamNumber]);
 const changeTeamMemberPanel=(next:'add'|'members'|null)=>{setTeamMemberPanel(next);const params=new URLSearchParams(window.location.search);if(next)params.set('section',next==='members'?'members':'add-members');else if(['members','add-members'].includes(params.get('section')??''))params.delete('section');const nextQuery=params.toString();navigate(window.location.pathname+(nextQuery?'?'+nextQuery:''))};
 const load=async()=>{setLoading(true);setError('');const u=await supabase.auth.getUser();if(u.error||!u.data.user){setError(u.error?.message||'Authenticated identity is unavailable.');setLoading(false);return;}const p=await supabase.from('profiles').select('id,display_name,username,avatar_url').eq('id',u.data.user.id).maybeSingle<Profile>();if(p.error||!p.data){setError(p.error?.message||'Profile could not be loaded.');setLoading(false);return;}setProfile(p.data);const a=await supabase.from('contractor_accounts').select('profile_id,contractor_id,is_commission_based,work_types,works_with,business_name').eq('profile_id',u.data.user.id).maybeSingle<ContractorAccount>();if(a.error){setError(a.error.message);setLoading(false);return;}if(a.data){setAccount(a.data);setCommissionBased(a.data.is_commission_based);setWorkTypes(a.data.work_types??[]);setWorksWith(a.data.works_with??[]);setBusinessName(a.data.business_name??'')}setLoading(false)};
 useEffect(()=>{void load()},[]);
 useEffect(()=>{if(!account||!teamSettingsExpanded)return;let active=true;const loadSettingsTeams=async()=>{setSettingsTeamsLoading(true);setSettingsTeamsError('');const result=await supabase.rpc('get_contractor_overview_phase4');if(!active)return;if(result.error){setSettingsTeamsError('Your teams could not be loaded. Please try again.');setSettingsTeamsLoading(false);return;}const payload=result.data as {teams?:ContractorTeamOption[]}|null;setSettingsTeams(Array.isArray(payload?.teams)?payload.teams:[]);setSettingsTeamsLoading(false)};void loadSettingsTeams();return()=>{active=false}},[account,teamSettingsExpanded,settingsTeamsRetry]);
 useEffect(()=>{if(account&&view==='setup'){navigate('/work/contractor?view=settings&section=setup');return;}if(!account||editing||!view)return;const allowed=new Set(['overview','create-team','explore','trash','team-dashboard','team-work','team-finance','team-settings','settings']);const teamViews=new Set(['team-dashboard','team-work','team-finance','team-settings']);if(!allowed.has(view)||(teamViews.has(view)&&!teamNumber))navigate('/work/contractor?view=overview')},[account,editing,view,teamNumber]);

 const toggle=(values:string[],value:string,setter:(v:string[])=>void)=>setter(values.includes(value)?values.filter(x=>x!==value):[...values,value]);
 const save=async()=>{if(!profile)return;if(commissionBased===null)return setError('Please choose whether you are a commission-based contractor.');if(!workTypes.length)return setError('Please select at least one contracting work type.');if(!worksWith.length)return setError('Please select workers, teams, or both.');setSaving(true);setError('');const r=await supabase.from('contractor_accounts').upsert({profile_id:profile.id,is_commission_based:commissionBased,work_types:workTypes,works_with:worksWith,business_name:businessName.trim()||null},{onConflict:'profile_id'}).select('profile_id,contractor_id,is_commission_based,work_types,works_with,business_name').single<ContractorAccount>();setSaving(false);if(r.error||!r.data){setError(r.error?.message||'Contractor profile could not be saved.');return;}const modeSave = await saveAccountMode(profile.id,'contractor');if(modeSave.error){setError(modeSave.error.message);return;}setLastAccountMode(profile.id,'contractor');setAccount(r.data);setSaved(true);window.setTimeout(()=>navigate(account?'/work/contractor?view=settings':'/work/contractor?view=overview'),500)};
 if (loading) return <WorkSocialPremiumLoader title="Contractor Account" message="Loading Contractor Account…" />;
 if(!profile)return <main style={shell}><section style={{...card,marginTop:18}} role="alert"><strong>Unable to load Contractor Account</strong><p style={{color:'#4B5563',fontSize:12}}>{error}</p><button type="button" onClick={()=>void load()}>Retry</button></section></main>;
 if(account&&!editing&&view==='create-team')return <ContractorOverviewPage profileId={profile.id} initialCreateTeamOpen/>;
 if(account&&!editing&&view==='entry')return <ContractorOverviewPage profileId={profile.id}/>;
 if(account&&!editing&&view==='dashboard')return <ContractorOverviewPage profileId={profile.id}/>;
 if(account&&!editing&&view==='explore')return <ContractorExplorePage profileId={profile.id}/>;
 if(account&&!editing&&view==='trash')return <ContractorTrashPage profileId={profile.id}/>;
 if(account&&!editing&&(!view||view==='overview'))return <ContractorOverviewPage profileId={profile.id}/>;
 if(account&&!editing&&view==='finance')return <ContractorOverviewPage profileId={profile.id}/>;
 if(account&&!editing&&view==='team-finance'&&teamNumber)return <ContractorTeamFinanceByNumber teamNumber={teamNumber}/>;
 if(account&&!editing&&view==='team-dashboard'&&teamNumber)return <ContractorTeamDashboardPage profileId={profile.id} displayName={profile.display_name} teamNumber={teamNumber}/>;
 if(account&&!editing&&view==='team-work'&&teamNumber)return <><ContractorTeamPage profileId={profile.id} teamNumber={teamNumber} onOpenAddMembers={()=>changeTeamMemberPanel('add')} onOpenMembers={()=>changeTeamMemberPanel('members')}/><ContractorAddMembersWorkflow profileId={profile.id} teamNumber={teamNumber} initialAddOpen={teamMemberPanel==='add'} initialMembersOpen={teamMemberPanel==='members'} onCloseAddMembers={()=>changeTeamMemberPanel(null)} onCloseMembers={()=>changeTeamMemberPanel(null)}/></>;
 if(account&&!editing&&view==='team-settings'&&teamNumber)return <ContractorTeamSettingsPage profileId={profile.id} teamNumber={teamNumber} returnToAccountSettings={query.get('from')==='account-settings'}/>;
 if(account&&!editing&&(view==='settings'||view==='setup'))return (
  <main style={shell}>
   <header style={{marginBottom:14}}>
    <div style={{color:'#2563EB',fontSize:10,fontWeight:900,letterSpacing:'.12em'}}>CONTRACTOR ACCOUNT</div>
    <h1 style={{margin:'4px 0',fontSize:34}}>Account Settings</h1>
    <p style={{margin:'4px 0 0',color:'#4B5563',fontSize:12}}>Manage your contractor profile and account preferences in one place.</p>
   </header>
   <section style={{...card,display:'grid',gap:10}}>
    <Info title="Contractor ID">{account.contractor_id}</Info>
    <Info title="Commission-based contractor">{account.is_commission_based?'Yes':'No'}</Info>
    <Info title="Contracting work">{account.work_types.join(' · ')}</Info>
    <Info title="Works with">{account.works_with.join(' · ')}</Info>
    <Info title="Company / Business Name">{account.business_name||'Not provided'}</Info>
   </section>
   <button type="button" aria-expanded={accountSetupExpanded} aria-controls="contractor-account-setup-panel"
    onClick={()=>navigate(accountSetupExpanded?'/work/contractor?view=settings':'/work/contractor?view=settings&section=setup')}
    style={{width:'100%',marginTop:12,minHeight:48,padding:'0 14px',display:'flex',alignItems:'center',justifyContent:'space-between',borderRadius:12,border:'1px solid #BFDBFE',background:'#EFF6FF',color:'#1D4ED8',fontWeight:900}}>
    <span>Account Setup</span>
    <span aria-hidden="true" style={{display:'inline-block',transition:'transform 180ms ease',transform:accountSetupExpanded?'rotate(180deg)':'rotate(0deg)'}}>⌄</span>
   </button>
   <div id="contractor-account-setup-panel" hidden={!accountSetupExpanded} style={{marginTop:10}}>
    <ContractorAccountSetupForm profile={profile} account={account} commissionBased={commissionBased} setCommissionBased={setCommissionBased} workTypes={workTypes} setWorkTypes={setWorkTypes} worksWith={worksWith} setWorksWith={setWorksWith} businessName={businessName} setBusinessName={setBusinessName} error={error} saving={saving} saved={saved} onSave={()=>void save()}/>
   </div>
   <button type="button" aria-expanded={teamSettingsExpanded} aria-controls="contractor-team-settings-panel"
    onClick={()=>navigate(teamSettingsExpanded?'/work/contractor?view=settings':'/work/contractor?view=settings&section=team-settings')}
    style={{width:'100%',marginTop:12,minHeight:48,padding:'0 14px',display:'flex',alignItems:'center',justifyContent:'space-between',borderRadius:12,border:'1px solid #BFDBFE',background:'#EFF6FF',color:'#1D4ED8',fontWeight:900}}>
    <span>Teams Settings</span>
    <span aria-hidden="true" style={{display:'inline-block',transition:'transform 180ms ease',transform:teamSettingsExpanded?'rotate(180deg)':'rotate(0deg)'}}>⌄</span>
   </button>
   <div id="contractor-team-settings-panel" hidden={!teamSettingsExpanded} style={{marginTop:10,display:teamSettingsExpanded?'grid':'none',gap:8}}>
    {settingsTeamsLoading?<div role="status" style={{padding:12,color:'#6B7280',fontSize:12}}>Loading your teams…</div>:settingsTeamsError?<div role="alert" style={{padding:12,borderRadius:10,border:'1px solid #FECACA',background:'#FEF2F2',color:'#991B1B',fontSize:12}}>{settingsTeamsError}<button type="button" onClick={()=>setSettingsTeamsRetry(value=>value+1)} style={{display:'block',marginTop:8,minHeight:36,padding:'0 12px',border:0,borderRadius:8,background:'#2563EB',color:'#fff',fontWeight:850}}>Retry</button></div>:settingsTeams.length?settingsTeams.map(team=><button key={team.team_id} type="button" onClick={()=>navigate(`/work/contractor?view=team-settings&team=${team.team_number}&from=account-settings`)} style={{minHeight:48,padding:'9px 12px',display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,border:'1px solid #E5E7EB',borderRadius:10,background:'#FFFFFF',color:'#111827',textAlign:'left'}}><span><strong style={{display:'block',fontSize:12}}>{team.team_name}</strong><small style={{color:'#6B7280',fontSize:10}}>Team {team.team_number} · {team.active_workers} active workers</small></span><span aria-hidden="true" style={{color:'#2563EB',fontSize:18}}>›</span></button>):<div style={{padding:12,border:'1px solid #E5E7EB',borderRadius:10,color:'#6B7280',fontSize:12}}>No teams found. Create a team from Contractor Overview first.</div>}
   </div>
   <div style={{marginTop:12}}><AccountModeSwitchCard currentMode="contractor" profileId={profile.id}/></div>
  </main>
 );
}
function ContractorAccountSetupForm({profile,account,commissionBased,setCommissionBased,workTypes,setWorkTypes,worksWith,setWorksWith,businessName,setBusinessName,error,saving,saved,onSave,onBack}:{profile:Profile;account:ContractorAccount|null;commissionBased:boolean|null;setCommissionBased:(v:boolean|null)=>void;workTypes:string[];setWorkTypes:(v:string[])=>void;worksWith:string[];setWorksWith:(v:string[])=>void;businessName:string;setBusinessName:(v:string)=>void;error:string;saving:boolean;saved:boolean;onSave:()=>void;onBack?:()=>void}){
 const toggle=(values:string[],value:string,setter:(v:string[])=>void)=>setter(values.includes(value)?values.filter(x=>x!==value):[...values,value]);
 return <section style={{...card,display:'grid',gap:17}}>{onBack&&<button type="button" onClick={onBack} style={{justifySelf:'start',minHeight:36,padding:'0 12px',border:'1px solid #E5E7EB',borderRadius:8,background:'#FFFFFF',color:'#374151',fontWeight:800}}>← Back to Account Settings</button>}<div style={{display:'flex',alignItems:'center',gap:12}}>{profile.avatar_url?<img src={profile.avatar_url} alt="Profile" width={58} height={58} style={{width:58,height:58,objectFit:'cover',borderRadius:17}}/>:<div style={{width:58,height:58,display:'grid',placeItems:'center',borderRadius:17,background:'#EFF6FF',border:'1px solid #DBEAFE',color:'#2563EB',fontWeight:950}}>{initials(profile.display_name??'')}</div>}<div><strong>{profile.display_name||'Your profile'}</strong>{profile.username&&<div style={{fontSize:11,color:'#4B5563'}}>@{profile.username}</div>}</div></div><fieldset style={{border:0,padding:0,margin:0}}><legend style={{fontWeight:900,fontSize:14}}>Commission-based contractor?</legend><div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginTop:8}}>{[true,false].map(v=><Choice key={String(v)} selected={commissionBased===v} onClick={()=>setCommissionBased(v)}>{v?'Yes':'No'}</Choice>)}</div></fieldset><fieldset style={{border:0,padding:0,margin:0}}><legend style={{fontWeight:900,fontSize:14}}>Contracting work</legend><div style={{display:'grid',gap:7,marginTop:8}}>{WORK_TYPES.map(v=><Choice key={v} selected={workTypes.includes(v)} onClick={()=>toggle(workTypes,v,setWorkTypes)}>{v}</Choice>)}</div></fieldset><fieldset style={{border:0,padding:0,margin:0}}><legend style={{fontWeight:900,fontSize:14}}>Works with</legend><div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginTop:8}}>{WORKS_WITH.map(v=><Choice key={v} selected={worksWith.includes(v)} onClick={()=>toggle(worksWith,v,setWorksWith)}>{v}</Choice>)}</div></fieldset><label style={{display:'grid',gap:7,fontWeight:900,fontSize:14}}>Company / Business Name <span style={{fontSize:10,color:'#6B7280'}}>Optional</span><input value={businessName} onChange={e=>setBusinessName(e.target.value)} maxLength={160} placeholder="Optional business name" style={input}/></label>{error&&<div role="alert" style={{padding:10,borderRadius:11,background:'#FEF2F2',border:'1px solid #FECACA',color:'#991B1B',fontSize:11}}>{error}</div>}<button type="button" disabled={saving} onClick={onSave} style={{minHeight:48,border:0,borderRadius:13,background:'#2563EB',color:'#fff',fontWeight:950}}>{saving?'Saving…':account?'Save Changes':'Save Contractor Profile'}</button>{saved&&<div role="status" style={{padding:12,borderRadius:12,background:'#EFF6FF',border:'1px solid #BFDBFE',color:'#1D4ED8',fontWeight:900}}>Saved Successfully ✓</div>}</section>;
}

function ContractorTeamFinanceByNumber({teamNumber}:{teamNumber:string}){
 const [teamId,setTeamId]=useState<number|null>(null),[error,setError]=useState('');
 useEffect(()=>{let active=true;const resolve=async()=>{const result=await supabase.rpc('get_contractor_team_context_by_number',{p_team_number:Number(teamNumber)});if(!active)return;if(result.error||!result.data?.[0]){setError(result.error?.message||'This Team Finance workspace is unavailable or unauthorized.');return;}setTeamId(Number(result.data[0].team_id));};void resolve();return()=>{active=false}},[teamNumber]);
 if(error)return <main style={shell}><section style={{...card,marginTop:18}} role="alert"><strong>Team Finance unavailable</strong><p style={{color:'#4B5563',fontSize:12}}>{error}</p><button type="button" onClick={()=>navigate(`/work/contractor?view=team-dashboard&team=${teamNumber}`)}>Back to Team Overview</button></section></main>;
 if(!teamId)return <WorkSocialPremiumLoader title="Team Finance" message="Resolving your Team Finance workspace…"/>;
 return <ContractorTeamFinancePage teamNumber={String(teamId)}/>;
}
function Info({title,children}:{title:string;children:ReactNode}){return <div style={{padding:12,borderRadius:14,border:'1px solid #E5E7EB',background:'#F8F9FA',color:'#111827'}}><span style={{fontSize:10,color:'#4B5563',fontWeight:850,textTransform:'uppercase',letterSpacing:'.08em'}}>{title}</span><div style={{marginTop:5,fontSize:13,fontWeight:800}}>{children}</div></div>}
function Choice({selected,onClick,children}:{selected:boolean;onClick:()=>void;children:ReactNode}){return <button type="button" aria-pressed={selected} onClick={onClick} style={{minHeight:44,padding:'9px 11px',borderRadius:12,border:selected?'1px solid #2563EB':'1px solid #E5E7EB',background:selected?'#EFF6FF':'#FFFFFF',color:selected?'#1D4ED8':'#4B5563',fontWeight:850,textAlign:'left'}}><span style={{marginRight:7}}>{selected?'✓':'○'}</span>{children}</button>}
