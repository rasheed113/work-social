import { useEffect, useState } from 'react';
import { InboxPage } from './InboxPage';
import { InboxGroupMaker } from '../components/InboxGroupMaker';
import { InboxGroupMenu } from '../components/InboxGroupMenu';
import { CallSpeakerEnhancer } from '../components/CallSpeakerEnhancer';
import { NotificationsPage } from './NotificationsPage';
import { WorkSocialUpdatesPage } from './WorkSocialUpdatesPage';
import { WorkSocialCallsPage } from './WorkSocialCallsPage';
import { WorkSocialAiAssistant } from '../../../features/ai/components/WorkSocialAiAssistantWithMode';
import { getLastAccountMode } from '../../../features/account/accountModePersistence';

type Tab = 'chats'|'updates'|'calls'|'ai-chat';
const tabs: {id:Tab;label:string;icon:string}[] = [
 {id:'chats',label:'Chats',icon:'▤'},
 {id:'updates',label:'Updates',icon:'◉'},
 {id:'calls',label:'Calls',icon:'☎'},
 {id:'ai-chat',label:'AI Chat',icon:'✦'},
];
function readTab():Tab { const value=new URLSearchParams(window.location.search).get('tab');return value==='updates'||value==='calls'||value==='ai-chat'?value:'chats'; }

export function ChatExperiencePage({profileId}:{profileId:string}){
 const [tab,setTab]=useState<Tab>(readTab);
 const accountMode=getLastAccountMode(profileId)??'contract';
 useEffect(()=>{
  const sync=()=>setTab(readTab());
  window.addEventListener('popstate',sync);
  document.body.classList.add('ws-chat-experience-active');
  return()=>{window.removeEventListener('popstate',sync);document.body.classList.remove('ws-chat-experience-active')};
 },[]);
 const select=(next:Tab)=>{
  setTab(next);
  const url=new URL(window.location.href);
  if(next==='chats')url.searchParams.delete('tab');else url.searchParams.set('tab',next);
  window.history.pushState({workSocial:true,kind:'chat-tab',tab:next},'',url.pathname+url.search);
 };
 return <div className="ws-chat-experience">
  <style>{`
   .ws-chat-experience{position:relative;display:flex;flex-direction:column;width:100%;height:100%;min-height:0;overflow:hidden;background:#F8F9FA;color:#111827}
   .ws-chat-experience__content{flex:1 1 auto;min-height:0;min-width:0;overflow:auto;padding-bottom:calc(76px + env(safe-area-inset-bottom));}
   .ws-chat-experience__content--chats{overflow:hidden;padding:0}
   .ws-chat-tabs{position:fixed;left:0;right:0;bottom:0;z-index:1400;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;padding:7px 8px calc(7px + env(safe-area-inset-bottom));border-top:1px solid #E5E7EB;background:rgba(255,255,255,.98);box-shadow:0 -5px 18px rgba(17,24,39,.07);backdrop-filter:blur(12px)}
   .ws-chat-tab{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:0;min-height:58px;padding:5px 2px;border:0;border-radius:14px;background:transparent;color:#6B7280;font:700 12px/1.2 inherit}
   .ws-chat-tab-icon{font-size:22px;line-height:1.1}
   .ws-chat-tab[aria-current="page"]{background:#EFF6FF;color:#1D4ED8}
   .ws-chat-tab:focus-visible{outline:2px solid #2563EB;outline-offset:2px}
   body.ws-chat-experience-active .ws-ai-launcher,body.ws-chat-experience-active .ws-ai-panel:not(.embedded){display:none!important}
   @media(min-width:768px){.ws-chat-tabs{left:50%;right:auto;width:min(620px,calc(100% - 32px));transform:translateX(-50%);border:1px solid #E5E7EB;border-bottom:0;border-radius:18px 18px 0 0}.ws-chat-experience__content{padding-bottom:88px}}
  `}</style>
  <div className={`ws-chat-experience__content${tab==='chats'?' ws-chat-experience__content--chats':''}`}>
   {tab==='chats'&&<><InboxPage profileId={profileId}/><InboxGroupMaker profileId={profileId}/><InboxGroupMenu profileId={profileId}/><CallSpeakerEnhancer/></>}
   {tab==='updates'&&<><WorkSocialUpdatesPage profileId={profileId}/><div style={{maxWidth:760,margin:'0 auto',padding:'0 14px 20px'}}><NotificationsPage/></div></>}
   {tab==='calls'&&<WorkSocialCallsPage profileId={profileId}/>}
   {tab==='ai-chat'&&<div style={{height:'100%',minHeight:0,display:'flex',flexDirection:'column'}}><WorkSocialAiAssistant profileId={profileId} accountMode={accountMode} embedded/></div>}
  </div>
  <nav className="ws-chat-tabs" aria-label="Chat navigation">
   {tabs.map(item=><button key={item.id} type="button" className="ws-chat-tab" aria-current={tab===item.id?'page':undefined} onClick={()=>select(item.id)}><span className="ws-chat-tab-icon" aria-hidden="true">{item.icon}</span><span>{item.label}</span></button>)}
  </nav>
 </div>;
}
