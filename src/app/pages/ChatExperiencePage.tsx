import { useEffect, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageProvider';
import { InboxPage } from './InboxPage';
import { InboxGroupMaker } from '../components/InboxGroupMaker';
import { InboxGroupMenu } from '../components/InboxGroupMenu';
import { WorkSocialUpdatesPage } from './WorkSocialUpdatesPage';
import { WorkSocialCallsPage } from './WorkSocialCallsPage';
import { WorkSocialAiAssistant } from '../../features/ai/components/WorkSocialAiAssistantWithMode';

type Tab = 'chats'|'updates'|'calls'|'ai-chat';
function readTab():Tab { const value=new URLSearchParams(window.location.search).get('tab');return value==='updates'||value==='calls'||value==='ai-chat'?value:'chats'; }
export function ChatExperiencePage({profileId,accountMode}:{profileId:string;accountMode:'salary_person'|'contract'|'contractor'}){
 const { t } = useLanguage();
 const tabs: {id:Tab;label:string;icon:string}[] = [
  {id:'chats',label:t('chatsTab'),icon:'▤'},
  {id:'updates',label:t('updatesTab'),icon:'◉'},
  {id:'calls',label:t('callsTab'),icon:'☎'},
  {id:'ai-chat',label:t('aiChatTab'),icon:'✦'},
 ];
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

   /* Premium 2027 Inbox + Chat refresh: visual-only overrides, preserving messaging behavior. */
   .ws-chat-experience{background:radial-gradient(circle at 92% 0%,rgba(124,58,237,.10),transparent 34%),radial-gradient(circle at 0% 45%,rgba(37,99,235,.07),transparent 32%),linear-gradient(180deg,#F7F8FF 0%,#F8FAFF 52%,#F8F6FF 100%);color:#15172F}
   .ws-chat-experience main.premium-chat-page{background:transparent!important;padding:0!important}
   .ws-chat-experience main.premium-chat-page>div{border:1px solid rgba(191,198,232,.62)!important;border-radius:22px!important;background:rgba(255,255,255,.82)!important;box-shadow:0 14px 38px rgba(48,54,110,.09),inset 0 1px 0 rgba(255,255,255,.95)!important;overflow:hidden!important}
   .ws-chat-experience main.premium-chat-page aside{padding:16px 13px!important;background:linear-gradient(180deg,rgba(250,251,255,.98),rgba(245,247,255,.96))!important;border-right:1px solid #E6E9F6!important}
   .ws-chat-experience main.premium-chat-page aside>div:first-child{min-height:48px!important;margin-bottom:10px!important}
   .ws-chat-experience main.premium-chat-page aside h1{font-size:27px!important;letter-spacing:-.045em!important;font-weight:950!important;color:#25245A!important;background:none!important;-webkit-text-fill-color:#25245A!important}
   .ws-chat-experience main.premium-chat-page aside .ws-premium-group-trigger{min-height:42px!important;padding:0 14px!important;border:1px solid #D8DDF8!important;border-radius:14px!important;background:linear-gradient(135deg,#FFFFFF,#F0EDFF)!important;color:#5B36C8!important;font-size:13px!important;font-weight:900!important;box-shadow:0 5px 14px rgba(91,54,200,.10)!important}
   .ws-chat-experience main.premium-chat-page aside input:not([type=file]){height:48px!important;min-height:48px!important;margin:5px 0 12px!important;padding:0 16px!important;border:1px solid #DDE2F2!important;border-radius:16px!important;background:#FFFFFF!important;color:#171A35!important;font-size:14px!important;box-shadow:0 5px 16px rgba(55,65,120,.045)!important}
   .ws-chat-experience main.premium-chat-page aside input::placeholder{color:#9299B1!important}
   .ws-chat-experience main.premium-chat-page aside>button:not(.ws-premium-group-trigger){min-height:76px!important;margin:5px 0!important;padding:10px 9px!important;border:1px solid #E9ECF7!important;border-radius:17px!important;background:rgba(255,255,255,.96)!important;box-shadow:0 4px 13px rgba(48,54,110,.045)!important;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease!important}
   .ws-chat-experience main.premium-chat-page aside>button:not(.ws-premium-group-trigger):active{transform:scale(.99)!important}
   .ws-chat-experience main.premium-chat-page aside>button:not(.ws-premium-group-trigger) .ws-chat-conversation-avatar-slot{width:48px!important;height:48px!important;flex-basis:48px!important;border:2px solid #FFFFFF!important;box-shadow:0 0 0 2px #E6E7FF,0 4px 10px rgba(70,75,150,.10)!important}
   .ws-chat-experience main.premium-chat-page aside>button:not(.ws-premium-group-trigger) .ws-chat-conversation-avatar{width:48px!important;height:48px!important;min-width:48px!important;min-height:48px!important}
   .ws-chat-experience main.premium-chat-page aside>button:not(.ws-premium-group-trigger) .ws-chat-conversation-name{font-size:14px!important;font-weight:900!important;color:#24264A!important}
   .ws-chat-experience main.premium-chat-page aside>button:not(.ws-premium-group-trigger) .ws-chat-conversation-copy small{margin-top:4px!important;font-size:12px!important;color:#7B829C!important}
   .ws-chat-experience .ws-chat-row-meta{font-size:11px!important;color:#8990A8!important}
   .ws-chat-experience .ws-chat-row-meta i{width:9px!important;height:9px!important;background:#6D5DFB!important;box-shadow:0 0 0 4px #EEEAFE!important}
   .ws-chat-experience main.premium-chat-page section{background:linear-gradient(180deg,#F9FAFF,#F5F7FF)!important}
   .ws-chat-experience main.premium-chat-page section>header{min-height:76px!important;padding:12px 17px!important;gap:12px!important;background:rgba(255,255,255,.94)!important;border-bottom:1px solid #E8EAF6!important;box-shadow:0 5px 18px rgba(47,54,112,.055)!important}
   .ws-chat-experience main.premium-chat-page section>header img{width:46px!important;height:46px!important;flex-basis:46px!important;border:3px solid #FFFFFF!important;box-shadow:0 0 0 2px #E4E5FF,0 5px 13px rgba(70,75,150,.12)!important}
   .ws-chat-experience main.premium-chat-page section>header strong{font-size:16px!important;font-weight:950!important;color:#25264D!important}
   .ws-chat-experience main.premium-chat-page section>header button{border:1px solid #E4E7F4!important;background:#F6F7FC!important;color:#4D50A4!important}
   .ws-chat-experience main.premium-chat-page section>div[style*="overflow-y"]{padding:16px 14px!important;background:radial-gradient(circle at 100% 0%,rgba(109,93,252,.055),transparent 28%),linear-gradient(180deg,#F7F8FE,#F4F7FF)!important}
   .ws-chat-experience .premium-message-bubble--own{background:linear-gradient(135deg,#6658E8 0%,#4F67DC 58%,#397BD8 100%)!important;border:1px solid rgba(255,255,255,.28)!important;border-radius:19px 19px 6px 19px!important;box-shadow:0 7px 18px rgba(79,94,210,.19),inset 0 1px 0 rgba(255,255,255,.2)!important}
   .ws-chat-experience .premium-message-bubble--other{background:rgba(255,255,255,.98)!important;border:1px solid #E5E8F5!important;border-radius:19px 19px 19px 6px!important;box-shadow:0 6px 16px rgba(50,58,115,.065)!important}
   .ws-chat-experience .premium-message-bubble--audio{min-width:min(230px,calc(100vw - 112px))!important}
   .ws-chat-experience .ws-chat-composer{padding:11px 12px calc(11px + env(safe-area-inset-bottom))!important;gap:8px!important;background:rgba(255,255,255,.97)!important;border-top:1px solid #E7EAF5!important;box-shadow:0 -5px 18px rgba(48,54,110,.045)!important}
   .ws-chat-experience .ws-chat-composer input:not([type=file]){height:48px!important;min-height:48px!important;border:1px solid #E2E6F2!important;background:#F6F7FC!important;color:#24264A!important;box-shadow:inset 0 1px 2px rgba(48,54,110,.025)!important}
   .ws-chat-experience .ws-chat-composer button{width:44px!important;min-width:44px!important;height:44px!important;border:1px solid #E6E8F3!important;background:linear-gradient(145deg,#FFFFFF,#F1F3FC)!important;color:#626A8B!important;box-shadow:0 3px 9px rgba(48,54,110,.055)!important}
   .ws-chat-experience .ws-chat-composer button[aria-label="Send message"],.ws-chat-experience .ws-chat-composer button[aria-label="Save message"]{border:0!important;background:linear-gradient(135deg,#6D5DFB,#397CE6)!important;color:#FFFFFF!important;box-shadow:0 6px 15px rgba(79,94,210,.23)!important}
   .ws-chat-experience .ws-chat-tabs{gap:5px!important;padding:8px 10px calc(8px + env(safe-area-inset-bottom))!important;border:1px solid rgba(219,224,245,.95)!important;border-bottom:0!important;border-radius:22px 22px 0 0!important;background:rgba(255,255,255,.94)!important;box-shadow:0 -8px 26px rgba(44,52,112,.09)!important;backdrop-filter:blur(22px)!important;-webkit-backdrop-filter:blur(22px)!important}
   .ws-chat-experience .ws-chat-tab{min-height:58px!important;border:1px solid transparent!important;border-radius:15px!important;color:#7C849E!important;font-size:11px!important;font-weight:850!important;transition:background .18s ease,color .18s ease,transform .18s ease!important}
   .ws-chat-experience .ws-chat-tab-icon{font-size:21px!important;line-height:1!important}
   .ws-chat-experience .ws-chat-tab[aria-current="page"]{border-color:#DDE2FF!important;background:linear-gradient(145deg,#EEF0FF,#F4EDFF)!important;color:#5147C7!important;box-shadow:inset 0 1px 0 #FFFFFF,0 4px 12px rgba(89,83,190,.08)!important}
   .ws-chat-experience .ws-chat-tab:active{transform:scale(.97)!important}
   .ws-chat-experience .ws-calls-page{max-width:820px!important;padding:20px 16px 34px!important}
   .ws-chat-experience .ws-calls-title{font-size:28px!important;letter-spacing:-.045em!important;color:#25264D!important}
   .ws-chat-experience .ws-call-row{padding:14px!important;border:1px solid #E6E9F6!important;border-radius:19px!important;background:rgba(255,255,255,.96)!important;box-shadow:0 6px 18px rgba(48,54,110,.055)!important}
   @media(max-width:767px){
    .ws-chat-experience main.premium-chat-page>div{border:0!important;border-radius:0!important;box-shadow:none!important;background:transparent!important}
    .ws-chat-experience main.premium-chat-page aside{padding:14px 12px!important;border-right:0!important}
    .ws-chat-experience main.premium-chat-page aside>div:first-child{margin-bottom:8px!important}
    .ws-chat-experience main.premium-chat-page aside>button:not(.ws-premium-group-trigger){min-height:72px!important}
    .ws-chat-experience main.premium-chat-page section>header{min-height:68px!important;padding:9px 12px!important}
    .ws-chat-experience main.premium-chat-page section>div[style*="overflow-y"]{padding:13px 11px!important}
    .ws-chat-experience .ws-chat-composer{gap:6px!important;padding-left:8px!important;padding-right:8px!important}
    .ws-chat-experience .ws-chat-composer button{width:40px!important;min-width:40px!important;height:40px!important}
    .ws-chat-experience .ws-chat-composer input:not([type=file]){min-width:0!important;height:44px!important;min-height:44px!important;padding-left:14px!important;padding-right:12px!important;font-size:14px!important}
    .ws-chat-experience .ws-chat-tabs{left:0!important;right:0!important;width:auto!important;transform:none!important}
   }
   @media(prefers-reduced-motion:reduce){.ws-chat-experience .ws-chat-tab,.ws-chat-experience main.premium-chat-page aside>button{transition:none!important}}
   /* Premium workspace icon system: colorful glass tiles with clear touch feedback. */
   .ws-chat-tabs{background:linear-gradient(110deg,rgba(213,201,255,.92),rgba(202,235,255,.94),rgba(255,218,239,.91))!important;border:1px solid rgba(255,255,255,.98)!important;box-shadow:0 -12px 30px rgba(80,67,166,.17)!important;backdrop-filter:blur(26px) saturate(170%)!important;-webkit-backdrop-filter:blur(26px) saturate(170%)!important}
   .ws-chat-tab{gap:5px!important;color:#625b91!important;font-weight:850!important;-webkit-tap-highlight-color:transparent!important;touch-action:manipulation!important}
   .ws-chat-tab-icon{display:grid!important;place-items:center!important;width:39px!important;height:34px!important;border:1px solid rgba(255,255,255,.96)!important;border-radius:13px!important;background:linear-gradient(140deg,rgba(255,255,255,.94),rgba(225,224,255,.82))!important;box-shadow:0 5px 13px rgba(91,77,171,.15),inset 0 1px 0 #fff!important;font-size:20px!important;filter:saturate(1.35)!important;transition:transform .16s ease,box-shadow .16s ease!important}
   .ws-chat-tab[aria-current="page"]{background:transparent!important;color:#432a9c!important}
   .ws-chat-tab[aria-current="page"] .ws-chat-tab-icon{background:linear-gradient(135deg,#9860ed,#5c72e8 55%,#31b6d4)!important;color:#fff!important;border-color:rgba(255,255,255,.85)!important;box-shadow:0 8px 18px rgba(91,77,205,.30),inset 0 1px 0 rgba(255,255,255,.4)!important;transform:translateY(-2px) scale(1.04)!important}
   .ws-chat-tab:active .ws-chat-tab-icon{transform:scale(.88)!important}
   @media(hover:hover){.ws-chat-tab:hover .ws-chat-tab-icon{transform:translateY(-2px)!important;box-shadow:0 8px 18px rgba(91,77,205,.23)!important}}
  `}</style>
  <div className={`ws-chat-experience__content${tab==='chats'?' ws-chat-experience__content--chats':''}`} data-active-chat-tab={tab}>
   {tab==='chats'&&<><InboxPage profileId={profileId}/><InboxGroupMaker profileId={profileId}/><InboxGroupMenu profileId={profileId}/></>}
   {tab==='updates'&&<WorkSocialUpdatesPage profileId={profileId}/>}
   {tab==='calls'&&<WorkSocialCallsPage profileId={profileId}/>}
   <div style={{display:tab==='ai-chat'?'flex':'none',height:'100%',minHeight:0,flexDirection:'column'}}><WorkSocialAiAssistant profileId={profileId} accountMode={accountMode} embedded active={tab==='ai-chat'}/></div>
  </div>
  <nav className="ws-chat-tabs" aria-label={t('chatNavigation')}>
   {tabs.map(item=><button key={item.id} type="button" className="ws-chat-tab" aria-current={tab===item.id?'page':undefined} onClick={()=>select(item.id)}><span className="ws-chat-tab-icon" aria-hidden="true">{item.icon}</span><span>{item.label}</span></button>)}
  </nav>
 </div>;
}
