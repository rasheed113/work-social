import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { ReactNode } from 'react';
import { supabase } from '../lib/supabase/client';
import { useMyOnlinePresence } from '../features/presence/useOnlinePresence';
import { HomePage } from './pages/HomePage';
import { WorkSocialUpdatesPage } from './pages/WorkSocialUpdatesPage';
import { CreatePostForm } from '../features/posts/components/CreatePostForm';
import { PagesModulePage } from './pages/PagesModulePage';
import { PageProfilePage } from './pages/PageProfilePage';
import { PagePostEditorPage } from './pages/PagePostEditorPage';
import { PageSettingsPage } from './pages/PageSettingsPage';
import { MarketplacePage } from '../features/marketplace/pages/MarketplacePage';
import { FriendsPage } from './pages/FriendsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { StableInboxCallControls } from './components/StableInboxCallControls';
import { ChatExperiencePage } from './pages/ChatExperiencePage';
import { BlockedUsersPage } from './pages/BlockedUsersPage';
import { TermsAndConditionsPage } from './pages/TermsAndConditionsPage';
import { GlobalModuleMenu } from './components/GlobalModuleMenu';
import { playNotificationSound, requestNotificationPermission, showBrowserNotification } from './services/notificationAudio';
import { WorkerIdentityPage } from '../features/worker/pages/WorkerIdentityPage';
import { WorkerWorkHousePage } from '../features/worker/pages/WorkerWorkHousePage';
import { WorkerWorkHistoryPage } from '../features/worker/pages/WorkerWorkHistoryPage';
import { WorkerFinancePage } from '../features/worker/pages/WorkerFinancePage';
import { WorkerSettingsPage } from '../features/worker/pages/WorkerSettingsPage';
import { WorkerNavigation } from '../features/worker/components/WorkerNavigation';
import { shouldShowWorkerNavigation } from './navigationVisibility';
import { ContractorAccountPage } from '../features/contractor/pages/ContractorAccountPage';
import { ExpenseManagerPage } from '../features/expense-manager/pages/ExpenseManagerPage';
import { consumeKeyboardBack, consumeOverlayBack, goBack, navigate, rememberCurrentHistoryEntry, watchKeyboardVisibility } from './navigationHistory';
import { shouldRestoreLastVisitedRoute } from './routePersistence';
import { useLanguage } from '../i18n/LanguageProvider';
import { contractorCopy } from '../i18n/contractorMessages';
export { navigate };

type Route = 'home' | 'createPost' | 'updates' | 'pages' | 'pageSettings' | 'pagePostEditor' | 'marketplace' | 'friends' | 'notifications' | 'profile' | 'settings' | 'inbox' | 'blockedUsers' | 'publicProfile' | 'work' | 'expenseManager' | 'terms';

function routeFromPath(pathname: string): Route {
  if (pathname === '/terms-and-conditions') return 'terms';
  if (pathname === '/create-post') return 'createPost';
  if (pathname === '/updates') return 'updates';
  if (/^\/pages\/[^/]+\/settings\/?$/.test(pathname)) return 'pageSettings';
  if (/^\/pages\/[^/]+\/posts\/(create|[^/]+\/edit)\/?$/.test(pathname)) return 'pagePostEditor';
  if (pathname === '/pages' || pathname.startsWith('/pages/')) return 'pages';
  if (pathname === '/marketplace' || pathname.startsWith('/marketplace/')) return 'marketplace';
  if (pathname === '/expense-manager' || pathname.startsWith('/expense-manager/')) return 'expenseManager';
  if (pathname === '/work' || pathname.startsWith('/work/')) return 'work';
  if (pathname === '/friends') return 'friends';
  if (pathname === '/notifications') return 'notifications';
  if (pathname === '/profile/settings') return 'settings';
  if (pathname === '/profile') return 'profile';
  if (pathname === '/blocked-users') return 'blockedUsers';
  if (pathname.startsWith('/profile/') && pathname.length > '/profile/'.length) return 'publicProfile';
  if (pathname === '/inbox' || pathname === '/chat') return 'inbox';
  return 'home';
}

function pageKeyFromPath(pathname: string): string {
  if (!pathname.startsWith('/pages/')) return '';
  try { return decodeURIComponent(pathname.slice('/pages/'.length)).split('/')[0] || ''; } catch { return ''; }
}

function viewedProfileId(pathname: string): string | null {
  if (!pathname.startsWith('/profile/')) return null;
  try { return decodeURIComponent(pathname.slice('/profile/'.length)) || null; } catch { return null; }
}


type WorkAccountMode = 'salary_person' | 'contract' | 'contractor';
interface RouterProps { profileId: string; accountMode: WorkAccountMode; }
const notificationCopy: Record<string, string> = { marketplace_availability_check: 'Please confirm whether your Marketplace listing is still available.', message: 'You have a new message.', friend_request: 'You have a new friend request.', friend_accept: 'Your friend request was accepted.', like: 'Someone liked your post.', comment: 'Someone commented on your post.', comment_reply: 'Someone replied to your comment.', mention_post: 'You were mentioned in a post.', mention_comment: 'You were mentioned in a comment.', post_tag_request: 'Someone tagged you in a post.', post_timeline_tag_request: 'Someone asked to add your post to their timeline.', follow: 'Someone started following you.' };

const LAST_VISITED_ROUTE_KEY = 'work-social:last-visited-route';
const INBOX_BACK_GUARD = '__wsInboxBackGuard';

function restoreLastVisitedRoute(): void {
  // Restore only when the app is launched at its root URL. A real deep link
  // must always win over the previously saved page.
  const navigationEntry = window.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (!shouldRestoreLastVisitedRoute({
    pathname: window.location.pathname,
    search: window.location.search,
    hash: window.location.hash,
    navigationType: navigationEntry?.type,
  })) return;
  try {
    const saved = window.localStorage.getItem(LAST_VISITED_ROUTE_KEY);
    if (!saved) return;
    const target = new URL(saved, window.location.origin);
    if (target.origin !== window.location.origin || target.pathname === '/') return;
    const supported = target.pathname === '/pages' || target.pathname.startsWith('/pages/')
      || target.pathname === '/marketplace'
      || target.pathname.startsWith('/marketplace/')
      || target.pathname === '/friends'
      || target.pathname === '/updates'
      || target.pathname === '/notifications'
      || target.pathname === '/profile'
      || target.pathname.startsWith('/profile/')
      || target.pathname === '/inbox'
      || target.pathname === '/chat'
      || target.pathname === '/blocked-users'
      || target.pathname === '/terms-and-conditions'
      || target.pathname === '/work'
      || target.pathname.startsWith('/work/')
      || target.pathname === '/expense-manager'
      || target.pathname.startsWith('/expense-manager/');
    if (!supported) return;
    window.history.replaceState(
      { ...(window.history.state ?? {}), __wsRouteIndex: 0, __wsRouteEntry: true },
      '',
      `${target.pathname}${target.search}${target.hash}`,
    );
  } catch {
    // Storage can be unavailable in private/restricted browser contexts.
  }
}

function persistLastVisitedRoute(): void {
  try {
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    window.localStorage.setItem(LAST_VISITED_ROUTE_KEY, current);
  } catch {
    // Route navigation must continue even when storage is unavailable.
  }
}

export function Router({ profileId, accountMode }: RouterProps) {
  const { t, language } = useLanguage();
  const c = (source: string) => contractorCopy(language, source);
  useMyOnlinePresence(profileId);
  const [route, setRoute] = useState<Route>(() => { restoreLastVisitedRoute(); return routeFromPath(window.location.pathname); });
  const [, setLocationVersion] = useState(() => `${window.location.pathname}${window.location.search}${window.location.hash}`);
  const [inviteMenuOpen, setInviteMenuOpen] = useState(false);
  const [inviteFeedback, setInviteFeedback] = useState('');
  const [notificationUnread, setNotificationUnread] = useState(0), [chatUnread, setChatUnread] = useState(0);
  const seenNotificationIdsRef = useRef(new Set<string>());
  const loadUnread = async () => { const { count, error } = await supabase.from('notifications').select('id',{count:'exact',head:true}).eq('receiver_id',profileId).eq('is_read',false); if(!error)setNotificationUnread(count??0); };
  const loadChatUnread = async () => { const { data: mine, error: memberError } = await supabase.from('conversation_members').select('conversation_id,last_read_at').eq('profile_id',profileId); if(memberError)return; const ids=(mine??[]).map((member:{conversation_id:string})=>member.conversation_id); if(!ids.length){setChatUnread(0);return;} const { data: incoming, error }=await supabase.from('messages').select('conversation_id,sender_id,created_at').in('conversation_id',ids).neq('sender_id',profileId); if(error)return; const readMap=new Map((mine??[]).map((member:{conversation_id:string;last_read_at:string|null})=>[member.conversation_id,member.last_read_at?new Date(member.last_read_at).getTime():0])); setChatUnread((incoming??[]).filter((message:{conversation_id:string;created_at:string})=>new Date(message.created_at).getTime()>(readMap.get(message.conversation_id)??0)).length); };
  useEffect(()=>{
    if(route!=='inbox')return;
    const state=window.history.state??{};
    if(state[INBOX_BACK_GUARD] || Number(state.__wsRouteIndex??0)>0)return;
    // Keep a same-URL sentinel only for a root/deep-linked Inbox entry.
    // Navigations that already have an in-app parent keep their normal stack.
    window.history.pushState({...state,[INBOX_BACK_GUARD]:true},'',
      `${window.location.pathname}${window.location.search}${window.location.hash}`);
    rememberCurrentHistoryEntry();
  },[route]);
  useEffect(()=>{
    window.history.scrollRestoration='manual';
    try {
      if(window.sessionStorage.getItem('work-social:reset-scroll-after-refresh')==='1'){
        window.sessionStorage.removeItem('work-social:reset-scroll-after-refresh');
        window.scrollTo(0,0);
        window.requestAnimationFrame(()=>window.scrollTo(0,0));
      }
    } catch { /* Scroll reset is best-effort when session storage is unavailable. */ }
    rememberCurrentHistoryEntry();
    persistLastVisitedRoute();
    const stopWatchingKeyboard=watchKeyboardVisibility();
    const sync=()=>{
      if(consumeKeyboardBack())return;
      if(consumeOverlayBack()){
        rememberCurrentHistoryEntry();
        return;
      }
      // A directly opened /inbox page may have no in-app route behind it.
      // Its one-time history guard turns the first Back press into Home
      // instead of allowing Android/browser navigation to leave the site.
      if(window.location.pathname==='/inbox' && !window.history.state?.[INBOX_BACK_GUARD]
        && Number(window.history.state?.__wsRouteIndex ?? 0)===0){
        const homeState={...(window.history.state??{}),__wsRouteIndex:0,__wsRouteEntry:true};
        delete (homeState as Record<string,unknown>)[INBOX_BACK_GUARD];
        window.history.replaceState(homeState,'','/');
        rememberCurrentHistoryEntry();
        persistLastVisitedRoute();
      }
      rememberCurrentHistoryEntry();
      persistLastVisitedRoute();
      flushSync(()=>{setLocationVersion(`${window.location.pathname}${window.location.search}${window.location.hash}`);setRoute(routeFromPath(window.location.pathname))});
    };
    const syncNavigation=()=>{
      rememberCurrentHistoryEntry();
      persistLastVisitedRoute();
      flushSync(()=>{
        setLocationVersion(`${window.location.pathname}${window.location.search}${window.location.hash}`);
        setRoute(routeFromPath(window.location.pathname));
      });
    };
    const persistOnExit=()=>persistLastVisitedRoute();
    window.addEventListener('popstate',sync);
    window.addEventListener('work-social:navigation',syncNavigation);
    window.addEventListener('pagehide',persistOnExit);
    return()=>{
      stopWatchingKeyboard();
      window.removeEventListener('popstate',sync);
      window.removeEventListener('work-social:navigation',syncNavigation);
      window.removeEventListener('pagehide',persistOnExit);
    };
  },[]);
  useEffect(()=>{let active=true;const onUserInteraction=()=>{if(!active||typeof Notification==='undefined'||Notification.permission!=='default'||localStorage.getItem('work-social:notification-permission-requested')==='1')return;localStorage.setItem('work-social:notification-permission-requested','1');void requestNotificationPermission();};window.addEventListener('pointerdown',onUserInteraction,{once:true});window.addEventListener('keydown',onUserInteraction,{once:true});return()=>{active=false;window.removeEventListener('pointerdown',onUserInteraction);window.removeEventListener('keydown',onUserInteraction)}},[]);
  useEffect(()=>{void loadUnread();void loadChatUnread();const channel=supabase.channel(`global-badges:${profileId}`).on('postgres_changes',{event:'INSERT',schema:'public',table:'notifications',filter:`receiver_id=eq.${profileId}`},payload=>{const row=payload.new as {id?:string;type?:string;receiver_id?:string};if(row.receiver_id!==profileId||!row.id||seenNotificationIdsRef.current.has(row.id))return;seenNotificationIdsRef.current.add(row.id);playNotificationSound();showBrowserNotification('Work Social',notificationCopy[row.type??'']??'You have a new notification.',`notification:${row.id}`);void loadUnread();}).on('postgres_changes',{event:'UPDATE',schema:'public',table:'notifications',filter:`receiver_id=eq.${profileId}`},()=>void loadUnread()).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages'},()=>void loadChatUnread()).on('postgres_changes',{event:'UPDATE',schema:'public',table:'conversation_members'},()=>void loadChatUnread()).subscribe();return()=>{void supabase.removeChannel(channel)}},[profileId]);
  useEffect(()=>{if(route==='notifications')void loadUnread();if(route==='inbox')void loadChatUnread()},[route]);

  const badge=(count:number)=>count>8?'9+':String(count);
  const inviteUrl = window.location.origin;
  const inviteMessage = `Join me on Work Social — a space to connect and manage work. ${inviteUrl}`;
  const copyInviteLink = async () => {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(inviteUrl);
      else {
        const input = document.createElement('textarea');
        input.value = inviteUrl;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        const copied = document.execCommand('copy');
        input.remove();
        if (!copied) throw new Error('Clipboard copy was unavailable');
      }
      setInviteFeedback('Invite link copied');
      setInviteMenuOpen(false);
      window.setTimeout(() => setInviteFeedback(''), 2400);
    } catch {
      setInviteFeedback('Could not copy link. Please use Share.');
      window.setTimeout(() => setInviteFeedback(''), 3000);
    }
  };
  const shareInvite = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Join Work Social', text: 'Join me on Work Social — a space to connect and manage work.', url: inviteUrl });
        setInviteMenuOpen(false);
      } catch (error) {
        if (error instanceof Error && error.name !== 'AbortError') {
          setInviteFeedback('Sharing was unavailable. Try WhatsApp or Copy Link.');
          window.setTimeout(() => setInviteFeedback(''), 3000);
        }
      }
      return;
    }
    setInviteFeedback('Your device does not support the share menu. Try WhatsApp or Copy Link.');
    window.setTimeout(() => setInviteFeedback(''), 3000);
  };
  const shareOnWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(inviteMessage)}`, '_blank', 'noopener,noreferrer');
    setInviteMenuOpen(false);
  };
  const publicId=viewedProfileId(window.location.pathname);
  const sharedPageParam = new URLSearchParams(window.location.search).get('sharePage');
  let createPostInitialContent = '';
  if (sharedPageParam) { try { const shared = new URL(sharedPageParam); if (shared.origin === window.location.origin && /^\/pages\/[^/]+\/?$/.test(shared.pathname)) createPostInitialContent = 'Sharing this Page on Work Social:\n' + shared.toString(); } catch { /* Ignore invalid shared Page links. */ } }
  const pathname=window.location.pathname;
  const pagePostIdFromPath = route === 'pagePostEditor' && /\/posts\/[^/]+\/edit\/?$/.test(pathname) ? decodeURIComponent(pathname.split('/').filter(Boolean)[3] || '') : undefined;
  const inboxPage:ReactNode=<ChatExperiencePage profileId={profileId} accountMode={accountMode}/>;
  const workPage:ReactNode=pathname==='/work/identity'
    ?<WorkerIdentityPage profileId={profileId}/>
    :pathname==='/work/finance'
      ?<WorkerFinancePage/>
      :pathname==='/work/settings/team-joining'
        ?<WorkerSettingsPage teamJoining/>
        :pathname==='/work/settings'
          ?<WorkerSettingsPage/>
          :pathname==='/work/contractor'
            ?<ContractorAccountPage/>
            :pathname==='/work/trash' && accountMode==='contractor'
              ?<ContractorAccountPage initialView="trash"/>
              :pathname==='/work/history'
              ?<WorkerWorkHistoryPage/>
              :<WorkerWorkHousePage/>;
  const pages:Record<Route,ReactNode>={
    home:<HomePage profileId={profileId}/> ,
    createPost:<CreatePostForm profileId={profileId} fullScreen initialContent={createPostInitialContent} onExit={()=>goBack('/')}/> ,
    updates:<WorkSocialUpdatesPage profileId={profileId}/>,
    pages:pathname==='/pages'?<PagesModulePage profileId={profileId} onNavigate={navigate}/>:<PageProfilePage pageKey={pageKeyFromPath(pathname)} viewerId={profileId}/>,
    pageSettings:<PageSettingsPage pageKey={pageKeyFromPath(pathname)} viewerId={profileId}/>,
    pagePostEditor:<PagePostEditorPage pageKey={pageKeyFromPath(pathname)} viewerId={profileId} postId={pagePostIdFromPath}/>,
    marketplace:<MarketplacePage profileId={profileId}/>,
    friends:<FriendsPage/>,
    notifications:<NotificationsPage/>,
    profile:<ProfilePage profileId={profileId}/>,
    settings:<SettingsPage/>,
    inbox:inboxPage,
    blockedUsers:<BlockedUsersPage/>,
    publicProfile:publicId?<ProfilePage profileId={publicId} viewerId={profileId}/>:<ProfilePage profileId={profileId}/>,
    work:workPage,
    expenseManager:<ExpenseManagerPage pathname={pathname} onNavigate={navigate}/>,
    terms:<TermsAndConditionsPage/>,
  };
  const navItems=[{route:'home' as Route,path:'/',icon:'home',label:t('home')},{route:'marketplace' as Route,path:'/marketplace',icon:'marketplace',label:t('marketplace')},{route:'friends' as Route,path:'/friends',icon:'friends',label:t('friends')},{route:'notifications' as Route,path:'/notifications',icon:'activity',label:t('activity'),count:notificationUnread},{route:'profile' as Route,path:'/profile',icon:'profile',label:t('profile')}];
  const renderNavIcon=(name:string)=>{const paths:Record<string,ReactNode>={home:<><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9"/><path d="M9 20v-6h6v6"/></>,marketplace:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10m6-10v10"/></>,friends:<><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,activity:<><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,profile:<><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>};return <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]??paths.home}</svg>;};

  return <>
    <style>{`\
      .ws-global-bottom-nav{position:fixed;left:0;right:0;bottom:0;z-index:11000;box-sizing:border-box;width:100vw;max-width:100vw;min-width:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;padding:8px max(3px,env(safe-area-inset-left)) calc(8px + env(safe-area-inset-bottom)) max(3px,env(safe-area-inset-right));background:linear-gradient(115deg,rgba(255,255,255,.97),rgba(247,249,255,.98) 55%,rgba(255,248,252,.98));border:1px solid #E2E8F5;border-radius:22px 22px 0 0;box-shadow:0 -5px 24px rgba(56,67,120,.09);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}
      .ws-global-bottom-nav__item{position:relative;min-width:0;width:100%;min-height:54px;padding:5px 2px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;overflow:hidden;white-space:nowrap;border:1px solid transparent;border-radius:14px;color:#77819A;background:transparent;cursor:pointer;transition:background .18s ease,border-color .18s ease,transform .18s ease}
      .ws-global-bottom-nav__item:active{transform:translateY(1px)}
      .ws-global-bottom-nav__item[data-active=true]{color:#4058C8;background:linear-gradient(145deg,#EAF0FF,#F2ECFF);border-color:#DCE3FF;box-shadow:0 3px 10px rgba(79,94,190,.1)}
      .ws-global-bottom-nav__item:focus-visible{outline:3px solid rgba(93,112,219,.28);outline-offset:2px}
      .ws-global-bottom-nav__icon{width:29px;height:27px;display:grid;place-items:center;border-radius:10px;color:inherit;background:rgba(226,232,255,.55)}
      .ws-global-bottom-nav__item[data-active=true] .ws-global-bottom-nav__icon{background:linear-gradient(135deg,#D9E5FF,#E8DCFF);color:#4655C8}
      .ws-global-bottom-nav__label{display:block;width:100%;max-width:100%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:clamp(8px,2.35vw,10px);line-height:1.2;letter-spacing:-.015em;font-weight:800;text-align:center}
      .ws-global-bottom-nav__badge{position:absolute;top:1px;right:calc(50% - 24px);min-width:16px;padding:2px 4px;box-sizing:border-box;border:1px solid #fff;border-radius:999px;background:linear-gradient(135deg,#F472B6,#DB2777);color:#fff;font-size:8px;line-height:1.2;font-weight:900}
      @media(max-width:360px){.ws-global-bottom-nav{gap:2px;padding-left:max(2px,env(safe-area-inset-left));padding-right:max(2px,env(safe-area-inset-right))}.ws-global-bottom-nav__item{min-height:51px;border-radius:11px}.ws-global-bottom-nav__icon{width:26px;height:24px}.ws-global-bottom-nav__label{font-size:7.5px}}
      .ws-main-header{position:sticky;top:0;z-index:900;width:100%;max-width:100%;min-width:0;margin:0 0 18px;padding:9px 12px;box-sizing:border-box;display:flex;align-items:center;gap:10px;min-height:68px;overflow:visible;background:linear-gradient(105deg,#EAF2FF 0%,#F2EDFF 48%,#FFF0F7 100%);border:1px solid #D9E3FA;border-top-color:#D9E3FA;border-radius:0 0 20px 20px;box-shadow:0 5px 18px rgba(51,65,117,.10);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}\
      .ws-main-header::before{content:none}\
      .ws-main-header__brand,.ws-main-header__chat{position:relative;z-index:1}\
      .ws-main-header__brand{display:flex;align-items:center;gap:10px;min-width:0;flex:1 1 auto;padding:3px 4px 3px 2px;border:0;border-radius:14px;background:transparent;color:#111827;cursor:pointer;text-align:left;transition:background .18s ease,transform .18s ease}\
      .ws-main-header__brand:hover{background:#F8F9FA}\
      .ws-main-header__brand:active{transform:translateY(1px)}\
      .ws-main-header__logo{position:relative;width:44px;height:44px;flex:0 0 44px;display:block;box-sizing:border-box;padding:4px;border:1px solid #D9E3FF;border-radius:14px;background:linear-gradient(145deg,#E8F0FF,#FCEBFA);box-shadow:0 4px 12px rgba(79,70,229,.13);object-fit:contain}\
      .ws-main-header__logo::after{content:none}\
      .ws-main-header__brand-copy{min-width:0;display:flex;flex-direction:column;justify-content:center;gap:2px;overflow:hidden}\
      .ws-main-header__title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:20px;line-height:1.08;font-weight:950;letter-spacing:-.035em;color:#6D28D9;-webkit-text-fill-color:#6D28D9;text-shadow:0 1px 0 rgba(255,255,255,.9)}\
      .ws-main-header__tagline{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px;line-height:1.3;font-weight:750;letter-spacing:.025em;text-transform:none;color:#475569}\
      .ws-invite-control{position:relative;z-index:5;flex:0 0 auto}
      .ws-invite-trigger{min-width:88px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:0 14px;border:1px solid #CDBCF4;border-radius:15px;background:linear-gradient(145deg,#FFFFFF 0%,#F2EBFF 55%,#EAF2FF 100%);color:#5B21B6;font-size:13px;font-weight:900;white-space:nowrap;cursor:pointer;box-shadow:0 5px 14px rgba(109,40,217,.14),inset 0 1px 0 #fff;transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}
      .ws-invite-trigger:hover{background:linear-gradient(145deg,#F5EEFF,#E4EDFF);border-color:#B99FEF;box-shadow:0 7px 18px rgba(109,40,217,.2),inset 0 1px 0 #fff;transform:translateY(-1px)}
      .ws-invite-trigger:focus-visible,.ws-invite-menu button:focus-visible{outline:2px solid #2563EB;outline-offset:2px}
      .ws-invite-menu{position:absolute;top:calc(100% + 8px);right:0;width:220px;padding:6px;border:1px solid #E5E7EB;border-radius:12px;background:#FFFFFF;box-shadow:0 12px 32px rgba(17,24,39,.16);z-index:1100}
      .ws-invite-menu button{width:100%;min-height:42px;display:flex;align-items:center;gap:10px;padding:8px 10px;border:0;border-radius:8px;background:transparent;color:#111827;text-align:left;font-size:13px;font-weight:700;cursor:pointer}
      .ws-invite-menu button:hover{background:#F3F4F6}
      .ws-invite-feedback{position:absolute;top:calc(100% + 8px);right:0;z-index:1101;max-width:240px;padding:8px 10px;border:1px solid #D1FAE5;border-radius:8px;background:#ECFDF5;color:#065F46;font-size:12px;font-weight:700;box-shadow:0 8px 20px rgba(17,24,39,.12)}
      .ws-main-header__chat{margin-left:0;min-width:82px;min-height:44px;flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:0 13px;box-sizing:border-box;border:1px solid #CDBCF4;border-radius:15px;color:#5420A8;background:linear-gradient(145deg,#FFFFFF 0%,#F2EBFF 55%,#EAF2FF 100%);box-shadow:0 5px 14px rgba(109,40,217,.14),inset 0 1px 0 #fff;font-weight:900;cursor:pointer;white-space:nowrap;transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}\
      .ws-main-header__chat:hover{background:linear-gradient(145deg,#F5EEFF,#E4EDFF);border-color:#B99FEF;box-shadow:0 7px 18px rgba(109,40,217,.2),inset 0 1px 0 #fff;transform:translateY(-1px)}\
      .ws-main-header__chat:active,.ws-invite-trigger:active{transform:translateY(1px);box-shadow:0 2px 7px rgba(109,40,217,.12)}\
      .ws-header-action-icon{width:19px;height:19px;display:block;flex:0 0 19px;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;fill:none}\
      .ws-header-action-label{font-size:12.5px;line-height:1;font-weight:900;letter-spacing:.01em}\
      .ws-invite-trigger:focus-visible,.ws-main-header__chat:focus-visible{outline:3px solid rgba(37,99,235,.3);outline-offset:2px}\
      .ws-main-header__brand:focus-visible,.ws-main-header__chat:focus-visible{outline:2px solid #2563EB;outline-offset:2px}\
      .ws-main-header__badge{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;border:1px solid rgba(255,255,255,.8);border-radius:999px;background:linear-gradient(135deg,#8B5CF6,#D946A5);color:#fff;font-size:10px;line-height:1;font-weight:900}\
      @media (max-width:420px){.ws-invite-trigger{min-width:78px;min-height:44px;padding:0 10px;font-size:12px}.ws-invite-menu{right:-45px;width:210px}.ws-main-header{padding-left:8px;padding-right:8px;gap:7px}.ws-main-header__brand{gap:8px}.ws-main-header__logo{width:38px;height:38px;flex-basis:38px;font-size:17px}.ws-main-header__title{font-size:16px}.ws-main-header__tagline{font-size:7px;letter-spacing:.1em}.ws-main-header__chat{min-width:72px;min-height:44px;padding:0 10px;font-size:12px}.ws-main-header__badge{min-width:18px;height:18px}}\
      @media (max-width:340px){.ws-invite-trigger{width:40px;height:44px;min-height:44px;padding:0}.ws-invite-label{display:none}.ws-main-header{gap:4px}.ws-main-header__brand{gap:5px;padding-left:0;padding-right:0}.ws-main-header__logo{width:34px;height:34px;flex-basis:34px;font-size:15px}.ws-main-header__title{font-size:13px}.ws-main-header__tagline{font-size:5px;letter-spacing:.065em}.ws-main-header__chat{min-width:0;padding:0 7px;font-size:11px;gap:4px}.ws-header-action-icon{width:16px;height:16px;flex-basis:16px}.ws-header-action-label{font-size:10px}}\
    `}</style>
    {route !== 'pageSettings' && route !== 'createPost' && route !== 'pagePostEditor' && <header className="ws-main-header">
      <button type="button" className="ws-main-header__brand" onClick={()=>navigate('/')} aria-label={c("Work Social")}><img className="ws-main-header__logo" src="/icons/work-social.png" alt="" aria-hidden="true"/><span className="ws-main-header__brand-copy"><strong className="ws-main-header__title">Work Social</strong><span className="ws-main-header__tagline">{c("Connect · Work · Grow")}</span></span></button>
      <div className="ws-invite-control">
        <button type="button" className="ws-invite-trigger" aria-haspopup="menu" aria-expanded={inviteMenuOpen} aria-label={c("Invite friends")} onClick={()=>setInviteMenuOpen(open=>!open)}>
          <svg className="ws-header-action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg><span className="ws-header-action-label ws-invite-label">{c("Invite")}</span>
        </button>
        {inviteMenuOpen&&<div className="ws-invite-menu" role="menu" aria-label={c("Invite friends")}>
          <button type="button" role="menuitem" onClick={()=>void copyInviteLink()}>▣ <span>{c("Copy Invite Link")}</span></button>
          <button type="button" role="menuitem" onClick={shareOnWhatsApp}>◉ <span>WhatsApp</span></button>
          <button type="button" role="menuitem" onClick={()=>void shareInvite()}>↗ <span>{c("More Sharing Options")}</span></button>
        </div>}
        {inviteFeedback&&<span className="ws-invite-feedback" role="status">{inviteFeedback}</span>}
      </div>
      {route==='inbox'?<button type="button" className="ws-main-header__chat" aria-label={c("Exit Inbox and return Home")} onClick={()=>navigate('/')}><svg className="ws-header-action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m10 17-5-5 5-5M5 12h14"/></svg><span className="ws-header-action-label">{c("Home")}</span></button>:<button type="button" className="ws-main-header__chat" aria-label={c("Open Chat")} onClick={()=>navigate('/inbox')}><svg className="ws-header-action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-6.5A7.5 7.5 0 1 1 20 11.5Z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/></svg><span className="ws-header-action-label">{c("Chat")}</span>{chatUnread>0&&<b className="ws-main-header__badge">{badge(chatUnread)}</b>}</button>}
      <GlobalModuleMenu onNavigate={navigate}/>
    </header>}
    <div className={route==='inbox'?'work-social-page-content work-social-inbox-content':'work-social-page-content'} style={{width:'100%',boxSizing:'border-box',paddingBottom:route==='inbox'||route==='createPost'||route==='pagePostEditor'?0:route==='home'?'calc(168px + env(safe-area-inset-bottom, 0px))':'calc(84px + env(safe-area-inset-bottom, 0px))',overflowX:'clip'}}>{pages[route]}</div>
    <StableInboxCallControls key={profileId} profileId={profileId}/>
    {route==='work'?(shouldShowWorkerNavigation(pathname)?<WorkerNavigation homeOnly={pathname.replace(/\/$/, '')==='/work/diary'}/>:null):route==='expenseManager'||route==='inbox'||route==='pageSettings'||route==='createPost'||route==='pagePostEditor'?null:<nav className="ws-global-bottom-nav" aria-label={t('mainNavigation')}>{navItems.map(item=>{const active=route===item.route||(item.route==='profile'&&route==='publicProfile');return <button className="ws-global-bottom-nav__item" data-active={active} key={item.route} type="button" onClick={()=>navigate(item.path)} aria-current={active?'page':undefined}><span className="ws-global-bottom-nav__icon">{renderNavIcon(item.icon)}</span><span className="ws-global-bottom-nav__label">{item.label}</span>{!!item.count&&<b className="ws-global-bottom-nav__badge">{badge(item.count)}</b>}</button>})}</nav>}
  </>;
}
