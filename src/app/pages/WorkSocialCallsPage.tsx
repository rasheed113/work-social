import { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageProvider';
import type { MessageKey } from '../../i18n/messages';
import { supabase } from '../../lib/supabase/client';
import { enableCallPush, getCallPushStatus } from '../services/callPush';

type CallRow = { id:string; call_id:string; conversation_id:string; caller_id:string; recipient_id:string; kind:'audio'|'video'; status:'ringing'|'connected'|'missed'|'rejected'|'ended'|'failed'; started_at:string; connected_at:string|null; ended_at:string|null; duration_seconds:number|null };
type Person = { id:string; display_name:string|null; username:string|null; avatar_url:string|null };

function callTime(value:string,language:'en'|'ur'){return new Intl.DateTimeFormat(language==='ur'?'ur-PK':'en-PK',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}).format(new Date(value))}
function callDuration(row:CallRow,t:(key:MessageKey)=>string){if(row.duration_seconds!==null)return `${Math.floor(row.duration_seconds/60)}:${String(row.duration_seconds%60).padStart(2,'0')}`;if(row.status==='connected')return t('inProgress');if(row.status==='ringing')return t('ringing');return t('notConnected')}

export function WorkSocialCallsPage({profileId}:{profileId:string}){
 const { t, language } = useLanguage();
 const [calls,setCalls]=useState<CallRow[]>([]);
 const [people,setPeople]=useState<Record<string,Person>>({});
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState<string|null>(null);
 const [pushEnabled,setPushEnabled]=useState(false);
 const [pushSupported,setPushSupported]=useState(true);
 const [pushBusy,setPushBusy]=useState(false);
 const [pushError,setPushError]=useState<string|null>(null);
 useEffect(()=>{let active=true;void getCallPushStatus(profileId).then(status=>{if(!active)return;setPushEnabled(status.enabled);setPushSupported(status.supported);if(status.reason)setPushError(status.reason)});return()=>{active=false}},[profileId]);
 const enableIncomingAlerts=async()=>{setPushBusy(true);setPushError(null);const status=await enableCallPush(profileId);setPushBusy(false);setPushEnabled(status.enabled);setPushSupported(status.supported);if(status.reason)setPushError(status.reason)};
 const load=useCallback(async()=>{
  setLoading(true);setError(null);
  const {data,error:e}=await supabase.from('call_sessions').select('id,call_id,conversation_id,caller_id,recipient_id,kind,status,started_at,connected_at,ended_at,duration_seconds').or(`caller_id.eq.${profileId},recipient_id.eq.${profileId}`).order('started_at',{ascending:false}).limit(100);
  if(e){setError(e.message);setLoading(false);return}
  const rows=(data??[]) as CallRow[],ids=[...new Set(rows.flatMap(row=>[row.caller_id,row.recipient_id]))];
  const profiles=ids.length?await supabase.from('profiles').select('id,display_name,username,avatar_url').in('id',ids):{data:[],error:null};
  if(profiles.error){setError(profiles.error.message);setLoading(false);return}
  setCalls(rows);setPeople(Object.fromEntries(((profiles.data??[]) as Person[]).map(person=>[person.id,person])));setLoading(false);
 },[profileId]);
 useEffect(()=>{void load();const channel=supabase.channel(`work-social-call-history:${profileId}`).on('postgres_changes',{event:'*',schema:'public',table:'call_sessions'},()=>void load()).subscribe();return()=>{void supabase.removeChannel(channel)}},[load,profileId]);
 const label=(row:CallRow)=>row.status==='missed'?(row.caller_id===profileId?t('noAnswer'):t('missedCall')):row.status==='rejected'?t('declined'):row.status==='failed'?t('failed'):row.status==='ringing'?t('ringing'):row.status==='connected'?t('connected'):t('callEnded');
 return <main className="ws-calls-page">
 <style>{`.ws-calls-page{width:100%;max-width:760px;margin:0 auto;padding:16px 14px 28px;color:#111827}.ws-calls-title{font-size:25px;font-weight:850;margin:4px 0}.ws-call-row{display:flex;align-items:center;gap:12px;padding:13px 12px;margin-top:9px;border:1px solid #E5E7EB;border-radius:16px;background:#fff;box-shadow:0 3px 12px rgba(17,24,39,.045)}.ws-call-avatar{width:52px;height:52px;flex:0 0 52px;border-radius:50%;object-fit:cover;background:#DBEAFE}.ws-call-name{font-size:15px;font-weight:800}.ws-call-meta{font-size:12px;color:#6B7280;margin-top:4px}.ws-call-status{font-size:13px;font-weight:750;color:#2563EB}.ws-call-empty{padding:26px 16px;border:1px dashed #D1D5DB;border-radius:16px;background:#F8F9FA;text-align:center;color:#6B7280;font-size:14px}`}</style>
 <h1 className="ws-calls-title">{t('callsHeading')}</h1><p style={{fontSize:14,color:'#6B7280',margin:'4px 0 16px'}}>{t('callRecordsIntro')}</p>
 <section style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap',padding:14,marginBottom:14,border:'1px solid #DBEAFE',borderRadius:16,background:'#EFF6FF'}}>
  <div style={{minWidth:0,flex:'1 1 190px'}}><strong style={{display:'block',fontSize:14,color:'#1E3A8A'}}>{t('incomingCallAlerts')}</strong><span style={{display:'block',marginTop:4,fontSize:12,lineHeight:1.45,color:'#475569'}}>{pushEnabled?t('deviceRegisteredCallNotifications'):t('backgroundCallAlertsHelp')}</span></div>
  <button type="button" onClick={()=>void enableIncomingAlerts()} disabled={pushBusy||pushEnabled||!pushSupported} style={{minHeight:42,padding:'0 14px',border:0,borderRadius:10,background:pushEnabled?'#DCFCE7':'#2563EB',color:pushEnabled?'#166534':'#fff',fontWeight:800,whiteSpace:'nowrap'}}>{pushBusy?t('enabling'):pushEnabled?t('alertsEnabled'):t('enableAlerts')}</button>
  {pushError&&<p role="alert" style={{width:'100%',margin:0,color:'#B91C1C',fontSize:12}}>{pushError}</p>}
 </section>
 {error&&<p role="alert" style={{color:'#B91C1C'}}>{error}</p>}
 {loading?<p>{t('loadingCallHistory')}</p>:!calls.length?<div className="ws-call-empty"><strong style={{display:'block',color:'#111827',fontSize:16,marginBottom:6}}>{t('noCallRecords')}</strong>{t('callRecordsHelp')}</div>:calls.map(row=>{const otherId=row.caller_id===profileId?row.recipient_id:row.caller_id,person=people[otherId];return <article className="ws-call-row" key={row.id}><img className="ws-call-avatar" src={person?.avatar_url||''} alt=""/><div style={{flex:1,minWidth:0}}><div className="ws-call-name">{person?.display_name||person?.username||t('workSocialMember')}</div><div className="ws-call-meta">{row.caller_id===profileId?t('outgoing'):t('incoming')} · {row.kind==='video'?t('videoCall'):t('voiceCall')} · {callTime(row.started_at,language)}</div><div className="ws-call-meta">{label(row)} · {callDuration(row,t)}</div></div><span className="ws-call-status" aria-label={label(row)}>{row.kind==='video'?'▣':'☎'}</span></article>})}
 </main>
}
