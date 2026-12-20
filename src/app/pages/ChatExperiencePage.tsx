import { useEffect, useState } from 'react';
import { InboxPage } from './InboxPage';
import { InboxGroupMaker } from '../components/InboxGroupMaker';
import { InboxGroupMenu } from '../components/InboxGroupMenu';
import { WorkSocialUpdatesPage } from './WorkSocialUpdatesPage';
import { WorkSocialCallsPage } from './WorkSocialCallsPage';
import { WorkSocialAiAssistant } from '../../features/ai/components/WorkSocialAiAssistantWithMode';

type Tab = 'chats'|'updates'|'calls'|'ai-chat';
const tabs: {id:Tab;label:string;icon:string}[] = [
 {id:'chats',label:'Chats',icon:'▤'},
 {id:'updates',label:'Updates',icon:'◉'},
 {id:'calls',label:'Calls',icon:'☎'},
 {id:'ai-chat',label:'AI Chat',icon:'✦'},
];
function readTab():Tab { const value=new URLSearchParams(window.location.search).get('tab');return value==='updates'||value==='calls'||value==='ai-chat'?value:'chats'; }
function readSharedPageUrl():string { const raw=new URLSearchParams(window.location.search).get('shareUpdate');if(!raw)return '';try{const parsed=new URL(raw);return parsed.origin===window.location.origin&&/^\/pages\/[^/]+\/?$/.test(parsed.pathname)?parsed.toString():''}catch{return ''} }

export function ChatExperiencePage({profileId,accountMode}:{profileId:string;accountMode:'salary_person'|'contract'|'contractor'}){
 const [tab,setTab]=useState<Tab>(readTab);
 useEffect(()=>{
  const sync=()=>setTab(readTab());
  window.addEventListener('popstate',sync);
  window.addEventListener('work-social:navigation',sync);
  document.body.classList.add('ws-chat-experience-active');
  return()=>{window.removeEventListener('popstate',sync);window.removeEventListener('work-social:navigation',sync);document.body.classList.remove('ws-chat-experience-active')};
 },[]);
 const select=(next:Tab)=>{
  // Chat tabs are local view state, not application routes. Keep Router's
  // /inbox route stable so Updates can never resolve to /notifications.
  setTab(next);
 };
 return <div className="ws-chat-experience">
  <style>{`
   .ws-chat-experience{position:relative;display:flex;flex-direction:column;width:100%;height:100%;min-height:0;overflow:hidden;background:#F8F9FA;color:#111827}
   .ws-chat-experience__content{flex:1 1 auto;min-height:0;min-width:0;overflow:auto;padding-bottom:calc(76px + env(safe-area-inset-bottom));}
   .ws-chat-experience__content--chats{overflow:hidden;padding:0 0 calc(76px + env(safe-area-inset-bottom))!important;box-sizing:border-box}
   body.ws-call-fullscreen-active .ws-chat-tabs{display:none!important}.ws-chat-tabs{position:fixed;left:0;right:0;bottom:0;z-index:1400;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;padding:7px 8px calc(7px + env(safe-area-inset-bottom));border-top:1px solid #E5E7EB;background:rgba(255,255,255,.98);box-shadow:0 -5px 18px rgba(17,24,39,.07);backdrop-filter:blur(12px)}
   .ws-chat-tab{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:0;min-height:58px;padding:5px 2px;border:0;border-radius:14px;background:transparent;color:#6B7280;font-family:inherit;font-size:12px;font-weight:700;line-height:1.2}
   .ws-chat-tab-icon{font-size:22px;line-height:1.1}
   .ws-chat-tab[aria-current="page"]{background:#EFF6FF;color:#1D4ED8}
   .ws-chat-tab:focus-visible{outline:2px solid #2563EB;outline-offset:2px}
   body.ws-chat-experience-active .ws-ai-launcher,body.ws-chat-experience-active .ws-ai-panel:not(.embedded){display:none!important}
   .ws-chat-experience main.premium-chat-page{height:100%!important;min-height:0!important;border:0!important;overflow:hidden!important}
   .ws-chat-experience main.premium-chat-page>div{border:0!important;border-radius:0!important;background:#F8F9FA!important;box-shadow:none!important}
   .ws-chat-experience main.premium-chat-page aside{background:#FFFFFF!important;border-right:1px solid #E5E7EB!important;padding:14px!important}
   .ws-chat-experience main.premium-chat-page aside h1{font-size:24px!important;font-weight:850!important;color:#111827!important;background:none!important;-webkit-text-fill-color:#111827!important;letter-spacing:-.03em!important}
   .ws-chat-experience main.premium-chat-page aside>button:not(.ws-premium-group-trigger){min-height:76px!important;border-radius:16px!important;border:0!important;border-bottom:1px solid #F3F4F6!important;box-shadow:none!important;margin:0!important;padding:10px 8px!important;background:#fff!important}
   .ws-chat-experience main.premium-chat-page aside>button:not(.ws-premium-group-trigger):hover{background:#F8FAFC!important;transform:none!important}
   .ws-chat-experience main.premium-chat-page aside>button:not(.ws-premium-group-trigger) img,.ws-chat-experience main.premium-chat-page aside>button:not(.ws-premium-group-trigger)>span:first-of-type{width:52px!important;height:52px!important;flex-basis:52px!important}
   .ws-chat-experience main.premium-chat-page aside>button:not(.ws-premium-group-trigger)>span:last-child strong{font-size:16px!important;font-weight:800!important}
   .ws-chat-experience main.premium-chat-page aside>button:not(.ws-premium-group-trigger)>span:last-child small{font-size:13px!important;font-weight:450!important;color:#6B7280!important}
   .ws-chat-row-meta{display:flex;flex:0 0 auto;align-self:stretch;flex-direction:column;align-items:flex-end;justify-content:space-between;gap:8px;padding:3px 2px;color:#6B7280;font-size:12px}
   .ws-chat-row-meta i{width:10px;height:10px;border-radius:50%;background:#2563EB;box-shadow:0 0 0 3px #DBEAFE}
   .ws-chat-experience main.premium-chat-page section>header{min-height:72px!important;padding:10px 14px!important;background:#FFFFFF!important;border-bottom:1px solid #E5E7EB!important;box-shadow:none!important}
   .ws-chat-experience main.premium-chat-page section>header strong{font-size:17px!important;font-weight:800!important}
   .ws-chat-experience main.premium-chat-page section>header>div:after{display:none!important}
   .ws-chat-experience main.premium-chat-page section>header>button{width:42px!important;height:42px!important;flex-basis:42px!important;border-radius:50%!important;background:#F3F4F6!important;color:#111827!important;border:0!important;font-size:21px!important}
   .ws-chat-experience main.premium-chat-page section>div[style*="overflow-y"]{background:#F8F9FA!important;padding:14px!important}
   .ws-chat-experience .premium-message-bubble--own{background:#2563EB!important;color:#FFFFFF!important;border:0!important;border-radius:18px 18px 5px 18px!important;box-shadow:0 2px 5px rgba(17,24,39,.10)!important;padding:11px 14px!important;font-size:15px!important;line-height:1.55!important}
   .ws-chat-experience .premium-message-bubble--other{background:#FFFFFF!important;color:#111827!important;border:1px solid #E5E7EB!important;border-radius:18px 18px 18px 5px!important;box-shadow:0 2px 5px rgba(17,24,39,.06)!important;padding:11px 14px!important;font-size:15px!important;line-height:1.55!important}
   .ws-chat-experience .premium-message-bubble--audio{min-width:230px!important}
   .ws-voice-player{display:flex;align-items:center;gap:9px;min-height:46px;width:100%;color:#111827}
   .ws-voice-player audio{display:none}
   .ws-voice-player.is-own{color:#fff}
   .ws-voice-play{width:40px;height:40px;flex:0 0 40px;border:0;border-radius:50%;display:grid;place-items:center;background:#EFF6FF;color:#1D4ED8;font-size:15px;font-weight:900}
   .ws-voice-player.is-own .ws-voice-play{background:#fff;color:#2563EB}
   .ws-voice-wave{display:flex;align-items:center;justify-content:space-between;gap:2px;flex:1;min-width:0;height:32px}
   .ws-voice-wave span{display:block;width:3px;max-height:28px;min-height:5px;border-radius:4px;background:currentColor}
   .ws-voice-duration{font-size:12px;font-weight:750;white-space:nowrap}
   .ws-chat-experience main.premium-chat-page section>div:last-child{position:relative;padding:10px!important;gap:8px!important;background:#FFFFFF!important;border-top:1px solid #E5E7EB!important}
   .ws-chat-experience main.premium-chat-page section>div:last-child input:not([type=file]){height:46px!important;min-height:46px!important;border-radius:999px!important;padding:10px 16px!important;background:#F3F4F6!important;border:1px solid #E5E7EB!important;font-size:15px!important}
   .ws-chat-experience main.premium-chat-page section>div:last-child button{min-width:44px!important;width:44px!important;height:44px!important;min-height:44px!important;border-radius:50%!important;border:0!important;background:#F3F4F6!important;color:#374151!important;font-size:18px!important;box-shadow:none!important}
   .ws-chat-experience main.premium-chat-page section>div:last-child button:last-child{background:#2563EB!important;color:#fff!important}
   .ws-emoji-trigger{font-size:23px!important;color:#6B7280!important}
   .ws-emoji-picker{position:absolute;left:10px;bottom:68px;z-index:80;display:grid;grid-template-columns:repeat(5,42px);gap:5px;padding:9px;border:1px solid #E5E7EB;border-radius:16px;background:#fff;box-shadow:0 12px 32px rgba(17,24,39,.16)}
   .ws-emoji-picker button{width:42px!important;height:42px!important;min-width:42px!important;border:0!important;border-radius:10px!important;background:#F8F9FA!important;font-size:23px!important}
   .ws-chat-experience .inbox-call-toolbar{width:96px!important;min-width:96px!important;flex-basis:96px!important;height:48px!important;border-radius:999px!important;background:transparent!important;box-shadow:none!important;gap:7px!important;padding:0!important}
   .ws-chat-experience .inbox-call-toolbar button{width:44px!important;height:44px!important;min-width:44px!important;flex-basis:44px!important;border:0!important;border-radius:50%!important;background:#F3F4F6!important;color:#111827!important;font-size:18px!important;box-shadow:none!important}
   .ws-chat-experience .inbox-call-toolbar button svg{width:20px;height:20px}
   .ws-chat-experience .inbox-call-toolbar button:disabled{opacity:.4}
   @media(max-width:767px){.ws-chat-experience main.premium-chat-page>div{height:100%!important}.ws-chat-experience main.premium-chat-page aside>button:not(.ws-premium-group-trigger){min-height:78px!important}.ws-chat-experience main.premium-chat-page section>header{min-height:66px!important}.ws-chat-experience main.premium-chat-page section>div:last-child{padding:8px!important}}
   @media(min-width:768px){.ws-chat-tabs{left:50%;right:auto;width:min(620px,calc(100% - 32px));transform:translateX(-50%);border:1px solid #E5E7EB;border-bottom:0;border-radius:18px 18px 0 0}.ws-chat-experience__content{padding-bottom:88px}}
  `}</style>
  <div className={`ws-chat-experience__content${tab==='chats'?' ws-chat-experience__content--chats':''}`} data-active-chat-tab={tab}>
   {tab==='chats'&&<><InboxPage profileId={profileId}/><InboxGroupMaker profileId={profileId}/><InboxGroupMenu profileId={profileId}/></>}
   {tab==='updates'&&<WorkSocialUpdatesPage profileId={profileId} initialText={readSharedPageUrl() ? 'A Page update from Work Social:\n'+readSharedPageUrl() : ''}/>}
   {tab==='calls'&&<WorkSocialCallsPage profileId={profileId}/>}
   <div style={{display:tab==='ai-chat'?'flex':'none',height:'100%',minHeight:0,flexDirection:'column'}}><WorkSocialAiAssistant profileId={profileId} accountMode={accountMode} embedded active={tab==='ai-chat'}/></div>
  </div>
  <nav className="ws-chat-tabs" aria-label="Chat navigation">
   {tabs.map(item=><button key={item.id} type="button" className="ws-chat-tab" aria-current={tab===item.id?'page':undefined} onClick={()=>select(item.id)}><span className="ws-chat-tab-icon" aria-hidden="true">{item.icon}</span><span>{item.label}</span></button>)}
  </nav>
 </div>;
}
