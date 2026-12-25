import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase/client';
import { signOut } from '../../features/auth/api/signOut';
import { accountModePath, getLastAccountMode, setLastAccountMode, type AccountMode } from '../../features/account/accountModePersistence';
import { getRegisteredAccounts, registerAccount, type RegisteredAccount } from '../../features/account/accountSessionRegistry';
import { useLanguage } from '../../i18n/LanguageProvider';

interface GlobalModuleMenuProps { onNavigate: (path: string) => void; }
type ModuleId = 'social' | 'work' | 'expense' | 'diary';
const modules: Array<{ id: ModuleId; path: string }> = [
  { id: 'social', path: '/' },
  { id: 'work', path: '/work' },
  { id: 'expense', path: '/expense-manager' },
  { id: 'diary', path: '/work/diary' },
];
const moduleLabels = { social: 'socialMedia', work: 'work', expense: 'expenseManager', diary: 'personalDiary' } as const;
function activeModule(pathname: string): ModuleId { if (pathname.startsWith('/expense-manager')) return 'expense'; if (pathname === '/work/diary') return 'diary'; if (pathname.startsWith('/work')) return 'work'; return 'social'; }
function modeFromPath(pathname: string): AccountMode | null { if (pathname.startsWith('/work/contractor')) return 'contractor'; if (pathname.startsWith('/work')) return null; return 'social'; }
function nameOf(account: RegisteredAccount) { return account.displayName.trim() || account.email.split('@')[0] || 'Work Social account'; }

export function GlobalModuleMenu({ onNavigate }: GlobalModuleMenuProps) {
  const { language, setLanguage, status: languageStatus, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [accounts, setAccounts] = useState<RegisteredAccount[]>([]);
  const [switching, setSwitching] = useState(false);
  const [switchStage, setSwitchStage] = useState('');
  const [switchError, setSwitchError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [appInstalled, setAppInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
  const [profileId, setProfileId] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const currentModule = activeModule(window.location.pathname);

  const syncAccount = async () => {
    const { data } = await supabase.auth.getSession();
    const session = data.session;
    if (!session?.user) return;
    const id = session.user.id;
    setProfileId(id);
    const { data: profile } = await supabase.from('profiles').select('display_name,avatar_url').eq('id', id).maybeSingle<{ display_name: string | null; avatar_url: string | null }>();
    registerAccount({ id, email: session.user.email ?? '', displayName: profile?.display_name ?? session.user.user_metadata?.display_name ?? session.user.email?.split('@')[0] ?? 'Work Social account', avatarUrl: profile?.avatar_url ?? null, session });
    setAccounts(getRegisteredAccounts());
  };

  useEffect(() => {
    const media = window.matchMedia('(display-mode: standalone)');
    const syncInstalled = () => setAppInstalled(media.matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
    const onInstalled = () => setAppInstalled(true);
    syncInstalled();
    media.addEventListener?.('change', syncInstalled);
    window.addEventListener('appinstalled', onInstalled);
    return () => { media.removeEventListener?.('change', syncInstalled); window.removeEventListener('appinstalled', onInstalled); };
  }, []);

  useEffect(() => {
    void syncAccount();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) return;
      const id = session.user.id;
      const existing = getRegisteredAccounts().find((item) => item.id === id);
      registerAccount({
        id,
        email: session.user.email ?? existing?.email ?? '',
        displayName: existing?.displayName ?? session.user.user_metadata?.display_name ?? session.user.email?.split('@')[0] ?? 'Work Social account',
        avatarUrl: existing?.avatarUrl ?? null,
        session,
      });
      setProfileId(id);
      setAccounts(getRegisteredAccounts());
    });
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => { if (open) void syncAccount(); }, [open]);
  useEffect(() => {
    if (!open && !accountOpen) return;
    const close = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) { setOpen(false); setAccountOpen(false); }
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open, accountOpen]);

  const closeAll = () => { setOpen(false); setAccountOpen(false); };
  const openAccountSwitcher = () => { setOpen(false); setAccountOpen(true); setAccounts(getRegisteredAccounts()); };
  useEffect(() => {
    const openFromProfile = () => openAccountSwitcher();
    window.addEventListener('work-social:open-account-switcher', openFromProfile);
    return () => window.removeEventListener('work-social:open-account-switcher', openFromProfile);
  }, []);

  const selectAccount = async (account: RegisteredAccount) => {
    if (switching) return;
    if (account.id === profileId) { closeAll(); return; }
    setSwitchError(null);
    setSwitchStage('Click received — starting secure session handoff.');
    setSwitching(true);
    let stage = 'starting session handoff';
    try {
      // Activate the saved session through the single shared Supabase client.
      // setSession refreshes an expired access token and persists any rotated
      // refresh token in the same auth storage used by the rest of the app.
      stage = 'Supabase setSession request';
      setSwitchStage('Connecting to the selected account…');
      const { data, error } = await supabase.auth.setSession({
        access_token: account.session.access_token,
        refresh_token: account.session.refresh_token,
      });
      if (error) throw error;
      stage = 'Supabase session accepted';
      setSwitchStage('Session accepted — verifying account identity…');
      if (!data.session) throw new Error('Supabase did not return an active session.');
      if (data.session.user.id !== account.id) {
        throw new Error('The selected account did not match the authenticated session. No account change was applied.');
      }

      stage = 'account identity verified';
      setSwitchStage('Account verified — opening its workspace…');
      registerAccount({ ...account, session: data.session });
      setProfileId(data.session.user.id);
      setAccounts(getRegisteredAccounts());
      const mode = getLastAccountMode(data.session.user.id) ?? 'social';
      closeAll();
      stage = 'workspace navigation';
      onNavigate(accountModePath(mode));
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Unknown error';
      setSwitchStage(`Stopped at: ${stage}.`);
      setSwitchError(`Account switch failed (${stage}): ${detail}`);
    } finally {
      setSwitching(false);
    }
  };

  const currentMode = profileId ? (modeFromPath(window.location.pathname) ?? getLastAccountMode(profileId) ?? 'social') : 'social';
  const logout = async () => {
    if (signingOut) return;
    if (profileId) setLastAccountMode(profileId, currentMode);
    setSigningOut(true);
    const { error } = await signOut();
    if (error) setSigningOut(false);
  };

  return <div ref={rootRef} className="ws-global-menu-wrap">
    <style>{`.ws-global-menu-wrap{position:relative;z-index:1002;flex:0 0 auto}
.ws-menu-trigger{width:42px;height:42px;display:grid;place-items:center;padding:0;border:1px solid #D8CCFA;border-radius:14px;color:#6D28D9;background:linear-gradient(145deg,#F5F0FF,#EAF2FF);box-shadow:0 4px 12px rgba(109,40,217,.12);cursor:pointer;transition:transform .18s ease,background .18s ease,border-color .18s ease,box-shadow .18s ease}
.ws-menu-trigger:hover{background:linear-gradient(145deg,#EBDDFF,#DDEBFF);border-color:#BFA7F2;box-shadow:0 6px 16px rgba(109,40,217,.17);transform:translateY(-1px)}
.ws-menu-trigger:focus-visible,.ws-icon:focus-visible,.ws-module:focus-visible,.ws-account:focus-visible,.ws-close:focus-visible{outline:3px solid rgba(37,99,235,.28);outline-offset:2px}
.ws-menu-trigger svg{width:20px;height:20px;stroke-width:2.2}
.ws-workspace-panel,.ws-account-panel{position:absolute;border:1px solid #E8E1F7;border-radius:20px;background:linear-gradient(155deg,#FFFFFF 0%,#FBF9FF 58%,#F5F8FF 100%);color:#172033;box-shadow:0 22px 60px rgba(46,30,91,.20),0 3px 12px rgba(15,23,42,.06);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);overflow:hidden}
.ws-workspace-panel{top:52px;right:0;width:min(326px,calc(100vw - 16px));padding:11px}
.ws-account-panel{position:fixed;top:78px;right:18px;width:min(350px,calc(100vw - 24px));padding:12px;z-index:1100}
.ws-head{display:flex;align-items:center;gap:11px;padding:9px 8px 13px;color:#172033}
.ws-head-copy{flex:1;min-width:0}
.ws-brand-logo{width:42px;height:42px;display:block;flex:0 0 42px;object-fit:contain;border:1px solid #DED2FA;border-radius:14px;padding:5px;background:linear-gradient(145deg,#F1E9FF,#E6F0FF);box-shadow:0 3px 10px rgba(109,40,217,.12)}
.ws-title{display:block;font-size:16px;line-height:1.3;font-weight:900;letter-spacing:-.025em;color:#6D28D9;text-shadow:0 1px 0 rgba(255,255,255,.9)}
.ws-sub{display:block;margin-top:4px;font-size:9px;line-height:1.35;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#8B7BAA}
.ws-actions{display:flex;gap:7px}
.ws-icon{width:36px;height:36px;display:grid;place-items:center;border:1px solid #DDD4F4;border-radius:12px;background:linear-gradient(145deg,#F5F0FF,#EAF2FF);color:#6D28D9;font-size:18px;cursor:pointer;transition:transform .18s ease,background .18s ease,border-color .18s ease}
.ws-icon:hover{transform:translateY(-1px);background:#EBDDFF;border-color:#BFA7F2}
.ws-icon.logout{color:#C2415D;background:linear-gradient(145deg,#FFF1F2,#FFF7F5);border-color:#F7D3D9}
.ws-icon.logout:hover{background:#FFE4E8;border-color:#F0B7C1}
.ws-divider{height:1px;background:linear-gradient(90deg,transparent,#E5DDF3 12%,#E5DDF3 88%,transparent);margin:1px 4px 9px}
.ws-section-label{padding:1px 10px 7px;color:#9B8BB4;font-size:9px;font-weight:850;letter-spacing:.13em;text-transform:uppercase}
.ws-module{width:100%;min-height:52px;display:flex;align-items:center;gap:12px;padding:5px 10px;border:1px solid transparent;border-radius:14px;background:transparent;color:#334155;text-align:left;cursor:pointer;transition:transform .16s ease,background .16s ease,border-color .16s ease,box-shadow .16s ease}
.ws-module:hover{transform:translateX(2px);background:#F7F4FF;border-color:#E9E0FA;color:#3B2670}
.ws-module[data-active=true]{background:linear-gradient(105deg,#F0E9FF,#EDF4FF);border-color:#D9CCF6;color:#5422A5;box-shadow:inset 3px 0 #7C3AED,0 3px 10px rgba(109,40,217,.07)}
.ws-module-icon{width:36px;height:36px;display:grid;place-items:center;flex:0 0 36px;border:1px solid #E8E1F5;border-radius:12px;background:#fff;font-size:17px;box-shadow:0 2px 6px rgba(46,30,91,.05)}
.ws-module[data-active=true] .ws-module-icon{border-color:#D8C9F5;background:#fff}
.ws-label{flex:1;font-size:13px;line-height:1.35;font-weight:750}
.ws-check{width:22px;height:22px;display:grid;place-items:center;border-radius:50%;background:#6D28D9;color:#fff;font-size:12px;font-weight:900}
.ws-tree{display:grid;gap:8px;max-height:min(60vh,420px);overflow:auto;padding:2px}
.ws-account{width:100%;display:flex;align-items:center;gap:11px;padding:10px;border:1px solid #E8E1F5;border-radius:14px;background:#fff;color:#172033;text-align:left;cursor:pointer;transition:background .16s ease,border-color .16s ease,box-shadow .16s ease}
.ws-account:hover{border-color:#CBB8F1;background:#FBF9FF;box-shadow:0 3px 10px rgba(109,40,217,.09)}
.ws-account:disabled{opacity:.65;cursor:wait}
.ws-avatar{width:42px;height:42px;display:grid;place-items:center;flex:0 0 42px;border:1px solid #DDD4F4;border-radius:13px;overflow:hidden;background:linear-gradient(145deg,#F1E9FF,#E6F0FF);color:#6D28D9;font-size:16px;font-weight:850}
.ws-avatar img{width:100%;height:100%;object-fit:cover}
.ws-copy{min-width:0;flex:1}
.ws-name{display:block;font-size:13px;line-height:1.35;font-weight:800;color:#172033;overflow-wrap:anywhere}
.ws-email{display:block;margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#7B8495;font-size:11px;line-height:1.35}
.ws-arrow{color:#6D28D9;font-size:22px;line-height:1}
.ws-language-options{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px 9px 10px 58px}
.ws-language-choice{min-height:40px;border:1px solid #E4DDF2;border-radius:11px;background:#FFFFFF;color:#43356A;font-family:inherit;font-size:12px;font-weight:750;cursor:pointer}
.ws-language-choice[aria-pressed=true]{border-color:#9B83E8;background:linear-gradient(135deg,#EDE9FE,#DBEAFE);color:#4C1D95;box-shadow:0 2px 8px rgba(109,40,217,.10)}
.ws-language-choice:disabled{opacity:.6;cursor:wait}
.ws-language-feedback{padding:0 10px 8px 58px;color:#64748B;font-size:11px;line-height:1.4}
.ws-pill{flex:0 0 auto;padding:5px 8px;border:1px solid #DCCEF8;border-radius:999px;background:#F2ECFF;color:#6D28D9;font-size:9px;font-weight:850;letter-spacing:.06em;text-transform:uppercase}
.ws-close{width:34px;height:34px;display:grid;place-items:center;border:1px solid #E8E1F5;border-radius:11px;background:#fff;color:#6B5A84;font-size:19px;font-weight:700;cursor:pointer}
.ws-close:hover{background:#F5F0FF;color:#5422A5}
.ws-switching{text-align:center;padding:18px 10px;color:#64748B;font-size:12px;line-height:1.5}
.ws-switch-error{margin:0 2px 9px;padding:10px 11px;border:1px solid #F4C9D0;border-radius:12px;background:#FFF1F2;color:#9F1239;font-size:11px;line-height:1.45;font-weight:650}
@media(max-width:600px){.ws-menu-trigger{width:38px;height:38px}.ws-workspace-panel{top:46px;right:0;width:min(300px,calc(100vw - 12px));padding:9px}.ws-account-panel{top:66px;right:6px;width:min(340px,calc(100vw - 12px));max-height:calc(100dvh - 78px);overflow:auto;padding:10px}.ws-head{padding:6px 5px 10px}.ws-account{padding:9px}.ws-avatar{width:40px;height:40px;flex-basis:40px}}`}</style>
    <button type="button" className="ws-menu-trigger" aria-label={t('navigate')} aria-expanded={open} onClick={() => setOpen(value => !value)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/></svg></button>
    {open && <div className="ws-workspace-panel" role="menu" aria-label="Work Social workspace menu"><div className="ws-head"><img className="ws-brand-logo" src="/icons/work-social.png" alt="Work Social logo" /><div className="ws-head-copy"><span className="ws-title">Work Social</span><span className="ws-sub">{t('yourWorkspace')}</span></div><div className="ws-actions"><button type="button" className="ws-icon" aria-label="Switch account" title="Switch account" onClick={openAccountSwitcher}>⇄</button><button type="button" className="ws-icon logout" aria-label="Logout" title="Logout" disabled={signingOut} onClick={() => void logout()}>⎋</button></div></div><div className="ws-divider"/><div className="ws-section-label">{t('navigate')}</div>{modules.map(module => <button key={module.id} type="button" role="menuitem" className="ws-module" data-active={currentModule === module.id} aria-current={currentModule === module.id ? 'page' : undefined} onClick={() => { closeAll(); onNavigate(module.path); }}><span className="ws-module-icon" aria-hidden="true">{module.id === 'social' ? <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.5-3 2.4-4.6 5.5-4.6 2.1 0 3.7.8 4.7 2.3"/><circle cx="17.5" cy="9" r="2.4"/><path d="M16 14.8c2.5-.2 4.1 1.2 4.5 3.7"/></svg> : module.id === 'work' ? '🧰' : module.id === 'expense' ? '💳' : '📔'}</span><span className="ws-label">{t(moduleLabels[module.id])}</span>{currentModule === module.id && <span className="ws-check" aria-label="Current workspace">✓</span>}</button>)}<button type="button" role="menuitem" className="ws-module" aria-expanded={languageOpen} aria-controls="ws-global-language-options" onClick={() => setLanguageOpen(value => !value)}><span className="ws-module-icon" aria-hidden="true">🌐</span><span className="ws-label">{t('appLanguage')}</span><span className="ws-pill">{language === 'ur' ? t('urdu') : t('english')}</span><span className="ws-arrow" aria-hidden="true">{languageOpen ? '⌃' : '›'}</span></button>{languageOpen && <div id="ws-global-language-options" className="ws-language-options" role="group" aria-label={t('chooseLanguage')} dir="ltr"><button type="button" className="ws-language-choice" aria-pressed={language === 'en'} disabled={languageStatus === 'loading' || languageStatus === 'saving'} onClick={() => void setLanguage('en')}>{t('english')}</button><button type="button" className="ws-language-choice" aria-pressed={language === 'ur'} disabled={languageStatus === 'loading' || languageStatus === 'saving'} onClick={() => void setLanguage('ur')}>{t('urdu')}</button></div>}{languageOpen && (languageStatus === 'loading' || languageStatus === 'saving' || languageStatus === 'saved' || languageStatus === 'load-error' || languageStatus === 'save-error') && <div className="ws-language-feedback" role={languageStatus.includes('error') ? 'alert' : 'status'}>{languageStatus === 'loading' ? t('languageLoading') : languageStatus === 'saving' ? t('languageSaving') : languageStatus === 'saved' ? t('languageSaved') : languageStatus === 'load-error' ? t('languageLoadError') : t('languageSaveError')}</div>}<button type="button" role="menuitem" className="ws-module" onClick={() => { closeAll(); window.dispatchEvent(new Event('work-social:open-user-guide')); }}><span className="ws-module-icon" aria-hidden="true">📖</span><span className="ws-label">{t('userGuide')}</span><span className="ws-arrow">›</span></button>{!appInstalled && <><div className="ws-divider"/><button type="button" className="ws-module" onClick={() => { closeAll(); window.dispatchEvent(new Event('work-social:request-install')); }}><span className="ws-module-icon" aria-hidden="true">📲</span><span className="ws-label">{t('installWorkSocial')}</span><span className="ws-arrow">›</span></button></>}</div>}
    {accountOpen && <section className="ws-account-panel" aria-label="Switch Account"><div className="ws-head"><div className="ws-head-copy"><span className="ws-title">{t('switchAccount')}</span><span className="ws-sub">{t('selectSignedInAccount')}</span></div><button type="button" className="ws-close" aria-label="Close account switcher" onClick={closeAll}>×</button></div>{switchError && <div className="ws-switch-error" role="alert">{switchError}</div>}{switching && <div className="ws-switching" role="status" aria-live="polite">{switchStage || 'Switching account…'}</div>}{accounts.length === 0 ? <div className="ws-switching">{t('noOtherAccount')}</div> : <div className="ws-tree">{accounts.map(account => <button key={account.id} type="button" className="ws-account" onClick={() => void selectAccount(account)} disabled={switching}><span className="ws-avatar">{account.avatarUrl ? <img src={account.avatarUrl} alt="" /> : nameOf(account).charAt(0).toUpperCase()}</span><span className="ws-copy"><span className="ws-name">{nameOf(account)}</span><span className="ws-email">{account.email}</span></span>{account.id === profileId ? <span className="ws-pill">Current</span> : <span className="ws-arrow">›</span>}</button>)}</div>}</section>}
  </div>;
}
