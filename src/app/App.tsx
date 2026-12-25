import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase/client';
import { getSession } from '../features/auth/api/getSession';
import { LoginForm } from '../features/auth/components/LoginForm';
import { SignupForm } from '../features/auth/components/SignupForm';
import { WorkSocialAiAssistant } from '../features/ai/components/WorkSocialAiAssistantWithMode';
import { MovableAiLauncher } from '../features/ai/components/MovableAiLauncher';
import { getSavedAccountMode, saveAccountMode } from '../features/account/accountModePersistence';
type WorkAccountMode = 'salary_person' | 'contract' | 'contractor';
import { Router } from './Router';
import { LanguageProvider } from '../i18n/LanguageProvider';
import { WorkSocialPremiumLoader } from './components/WorkSocialPremiumLoader';
import { InactivityWelcomeBackPrompt } from './components/InactivityWelcomeBackPrompt';
import './install-prompt.css';
import '../i18n/language.css';
import './components/user-guide/user-guide.css';
import { WorkSocialUserGuide } from './components/user-guide/WorkSocialUserGuide';
import { getUserFacingErrorMessage } from '../lib/errors/userFacingError';

const AUTH_INIT_TIMEOUT_MS = 8000;
const MIN_SPLASH_VISIBLE_MS = 2000;
function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> { return Promise.race([promise, new Promise<T>((_, reject) => { window.setTimeout(() => reject(new Error(message)), timeoutMs); })]); }

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [showSignup, setShowSignup] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [accountMode, setAccountMode] = useState<WorkAccountMode>('contract');
  const [minimumSplashElapsed, setMinimumSplashElapsed] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setMinimumSplashElapsed(true), MIN_SPLASH_VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, []);
  // Keep CSS overlays aligned to the Android/iOS visual viewport when the keyboard opens.
  useEffect(() => {
    const root = document.documentElement;
    const viewport = window.visualViewport;
    const revealFocusedField = () => {
      const active = document.activeElement;
      if (!(active instanceof HTMLElement)) return;
      const modal = active.closest('.ws-keyboard-scroll-space');
      if (!modal) return;
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          if (document.activeElement === active) active.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
        });
      });
    };
    const syncViewport = () => {
      const height = viewport?.height ?? window.innerHeight;
      root.style.setProperty('--ws-visual-viewport-height', `${height}px`);
      root.style.setProperty('--ws-visual-viewport-offset-top', `${viewport?.offsetTop ?? 0}px`);
      if (height < window.innerHeight - 100) revealFocusedField();
    };
    syncViewport();
    document.addEventListener('focusin', revealFocusedField, true);
    viewport?.addEventListener('resize', syncViewport);
    viewport?.addEventListener('scroll', syncViewport);
    window.addEventListener('resize', syncViewport);
    return () => {
      document.removeEventListener('focusin', revealFocusedField, true);
      viewport?.removeEventListener('resize', syncViewport);
      viewport?.removeEventListener('scroll', syncViewport);
      window.removeEventListener('resize', syncViewport);
      root.style.removeProperty('--ws-visual-viewport-height');
      root.style.removeProperty('--ws-visual-viewport-offset-top');
    };
  }, []);
  useEffect(() => { if (!session?.user.id) return; const profileId = session.user.id; let active = true; let modeSyncVersion = 0; const syncMode = async () => { const version = ++modeSyncVersion; const [savedMode, worker, contractor] = await Promise.all([getSavedAccountMode(profileId), supabase.from('worker_profiles').select('worker_type').eq('profile_id', profileId).maybeSingle<{ worker_type: 'salary_person' | 'contract' }>(), supabase.from('contractor_accounts').select('profile_id').eq('profile_id', profileId).maybeSingle<{ profile_id: string }>()]); if (!active || version !== modeSyncVersion) return; const selected: WorkAccountMode | null = savedMode ?? (contractor.data ? 'contractor' : worker.data?.worker_type ?? null); if (!selected) return; setAccountMode(selected); if (!savedMode) { const saved = await saveAccountMode(profileId, selected); if (saved.error) console.error('Could not persist the account mode selected from the saved account record.', saved.error); } }; void syncMode(); const onModeChange = (event: Event) => { const detail = (event as CustomEvent<{ profileId?: string; mode?: WorkAccountMode }>).detail; if (!detail?.profileId || detail.profileId !== profileId) return; if (detail.mode === 'salary_person' || detail.mode === 'contract' || detail.mode === 'contractor') { modeSyncVersion += 1; setAccountMode(detail.mode); return; } void syncMode(); }; window.addEventListener('work-social:account-mode-changed', onModeChange); return () => { active = false; window.removeEventListener('work-social:account-mode-changed', onModeChange); }; }, [session?.user.id]);
  useEffect(() => {
    let active = true;
    async function initializeAuth() {
      const url = new URL(window.location.href);
      const code = url.searchParams.get('code');
      const oauthError = url.searchParams.get('error_description') || url.searchParams.get('error');
      if (oauthError) { url.search = ''; window.history.replaceState({}, '', `${url.pathname}${url.hash}`); if (active) setAuthError(getUserFacingErrorMessage(oauthError, 'Sign-in could not be completed. Please try again.')); }
      try {
        if (code) {
          const { error } = await withTimeout(supabase.auth.exchangeCodeForSession(code), AUTH_INIT_TIMEOUT_MS, 'Authentication is taking too long. You can continue and retry without blocking the app.');
          url.searchParams.delete('code'); url.searchParams.delete('state'); window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`); if (error && active) setAuthError(getUserFacingErrorMessage(error, 'Sign-in could not be completed. Please try again.'));
        }
        const { data, error } = await withTimeout(getSession(), AUTH_INIT_TIMEOUT_MS, 'Authentication initialization timed out. The app will continue and retry in the background.');
        if (!active) return; if (error) setAuthError(getUserFacingErrorMessage(error, 'We could not restore your session. Please sign in again.')); setSession(data.session);
      } catch (error) { if (active) setAuthError(getUserFacingErrorMessage(error, 'Authentication could not be initialized. Please try again.')); }
      finally { if (active) setInitializing(false); }
    }
    void initializeAuth();
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => { if (active) { setSession(nextSession); setAuthError(null); } });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);
  if (initializing || !minimumSplashElapsed) return <WorkSocialPremiumLoader title="Opening Work Social" message="Checking your secure session and preparing your workspace." status="Securing your workspace" />;
  if (!session) return <main className="app-shell auth-screen" style={{ background: 'radial-gradient(circle at 15% 15%, rgba(109,93,252,.20), transparent 32%), radial-gradient(circle at 88% 85%, rgba(34,193,220,.16), transparent 30%), linear-gradient(135deg, #080b16 0%, #11162a 48%, #09151b 100%)', minHeight: '100dvh', width: '100%', padding: '24px', boxSizing: 'border-box', position: 'relative', overflowX: 'hidden' }}>{authError && <p role="alert">{authError}</p>}{showSignup ? <SignupForm onLogin={() => { setAuthError(null); setShowSignup(false); }} /> : <LoginForm onSignup={() => { setAuthError(null); setShowSignup(true); }} />}<style>{`.auth-screen::before{content:'';position:fixed;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 0%,rgba(255,255,255,.035) 48%,transparent 62%);}.auth-screen>.ws-auth-card{position:relative;z-index:1;}.auth-screen>[role=alert]{position:fixed;top:18px;left:50%;transform:translateX(-50%);z-index:5;width:min(calc(100% - 32px),438px);margin:0;padding:11px 14px;border:1px solid rgba(248,113,113,.28);border-radius:13px;background:rgba(45,16,25,.88);color:#fecaca;box-shadow:0 14px 34px rgba(0,0,0,.28);backdrop-filter:blur(14px);}`}</style></main>;
  return <main className="app-shell" style={{ height: '100dvh', minHeight: 0, padding: 0, boxSizing: 'border-box', overflowX: 'visible', overflowY: 'visible', width: '100%', maxWidth: '100vw', minWidth: 0 }}>
    <LanguageProvider key={session.user.id} userId={session.user.id}>
    <div className="work-social-router-shell" style={{ height: '100%', width: '100%', maxWidth: '100%', minHeight: 0, minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'visible' }}>
      <Router profileId={session.user.id} accountMode={accountMode} />
    </div>
    <WorkSocialAiAssistant profileId={session.user.id} accountMode={accountMode} />
    <MovableAiLauncher />
    <InactivityWelcomeBackPrompt userId={session.user.id} displayName={String(session.user.user_metadata?.display_name || session.user.user_metadata?.full_name || session.user.user_metadata?.name || session.user.email?.split('@')[0] || 'there')} />
    <WorkSocialUserGuide userId={session.user.id} />
    <style>{`.work-social-router-shell > header{flex:0 0 auto;position:sticky!important;top:0!important}.work-social-router-shell > div.work-social-page-content{flex:1 1 auto;min-height:0!important;min-width:0!important;width:100%!important;max-width:100%!important;overflow-y:auto!important;overflow-x:clip!important;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}.work-social-router-shell > nav{flex:0 0 auto}.work-social-router-shell > div.work-social-inbox-content{overflow-y:hidden!important;overflow-x:hidden!important;min-height:0!important;padding-bottom:0!important}.work-social-router-shell > div.work-social-inbox-content main.premium-chat-page{height:100%!important;min-height:0!important}@media(max-width:767px){.work-social-router-shell > div.work-social-inbox-content{padding-bottom:0!important}.work-social-router-shell > div.work-social-inbox-content main.premium-chat-page{height:100%!important}}`}</style>
    </LanguageProvider>
  </main>;
}
