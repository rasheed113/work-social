import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase/client';
import { signOut } from '../../features/auth/api/signOut';
import { accountModePath, getLastAccountMode, setLastAccountMode, type AccountMode } from '../../features/account/accountModePersistence';
import { getRegisteredAccounts, registerAccount, type RegisteredAccount } from '../../features/account/accountSessionRegistry';

interface GlobalModuleMenuProps { onNavigate: (path: string) => void; }
type ModuleId = 'social' | 'work' | 'expense' | 'diary';
const modules: Array<{ id: ModuleId; label: string; path: string }> = [
  { id: 'social', label: 'Social Media', path: '/' },
  { id: 'work', label: 'Work', path: '/work' },
  { id: 'expense', label: 'Expense Manager', path: '/expense-manager' },
  { id: 'diary', label: 'Personal Diary', path: '/work/diary' },
];
function activeModule(pathname: string): ModuleId { if (pathname.startsWith('/expense-manager')) return 'expense'; if (pathname === '/work/diary') return 'diary'; if (pathname.startsWith('/work')) return 'work'; return 'social'; }
function modeFromPath(pathname: string): AccountMode | null { if (pathname.startsWith('/work/contractor')) return 'contractor'; if (pathname.startsWith('/work')) return null; return 'social'; }
function nameOf(account: RegisteredAccount) { return account.displayName.trim() || account.email.split('@')[0] || 'Work Social account'; }

export function GlobalModuleMenu({ onNavigate }: GlobalModuleMenuProps) {
  const [open, setOpen] = useState(false);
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
.ws-workspace-panel,.ws-account-panel{position:absolute;border:1px solid #e5e7eb;border-radius:14px;background:#fff;color:#111827;box-shadow:0 16px 40px rgba(15,23,42,.16);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
.ws-workspace-panel{top:48px;right:0;width:min(300px,calc(100vw - 16px));padding:10px}
.ws-account-panel{position:fixed;top:78px;right:18px;width:min(340px,calc(100vw - 24px));padding:12px;z-index:1100}
.ws-head{display:flex;align-items:center;gap:10px;padding:7px 6px 11px;color:#111827}
.ws-head-copy{flex:1;min-width:0}
.ws-title{display:block;font-size:14px;line-height:1.35;font-weight:800;color:#111827}
.ws-sub{display:block;margin-top:3px;font-size:10px;line-height:1.4;font-weight:650;letter-spacing:.045em;text-transform:uppercase;color:#6b7280}
.ws-actions{display:flex;gap:7px}
.ws-icon{width:34px;height:34px;display:grid;place-items:center;border:1px solid #dbeafe;border-radius:9px;background:#eff6ff;color:#1d4ed8;font-size:18px;cursor:pointer;transition:background .18s ease,border-color .18s ease}
.ws-icon:hover{background:#dbeafe;border-color:#93c5fd}
.ws-icon.logout{color:#b91c1c;background:#fef2f2;border-color:#fecaca}
.ws-icon.logout:hover{background:#fee2e2;border-color:#fca5a5}
.ws-divider{height:1px;background:#e5e7eb;margin:0 2px 7px}
.ws-module{width:100%;min-height:44px;display:flex;align-items:center;gap:10px;padding:0 11px;border:1px solid transparent;border-radius:9px;background:transparent;color:#374151;text-align:left;cursor:pointer;transition:background .16s ease,border-color .16s ease,color .16s ease}
.ws-module:hover{background:#f8fafc;border-color:#e5e7eb;color:#111827}
.ws-module[data-active=true]{background:#eff6ff;border-color:#bfdbfe;color:#1d4ed8}
.ws-dot{width:8px;height:8px;flex:0 0 8px;border-radius:50%;background:#9ca3af}
.ws-module[data-active=true] .ws-dot{background:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.12)}
.ws-label{flex:1;font-size:13px;line-height:1.35;font-weight:650}
.ws-check{color:#2563eb;font-weight:900}
.ws-tree{display:grid;gap:8px;max-height:min(60vh,420px);overflow:auto;padding:2px}
.ws-account{width:100%;display:flex;align-items:center;gap:11px;padding:10px;border:1px solid #e5e7eb;border-radius:11px;background:#fff;color:#111827;text-align:left;cursor:pointer;transition:background .16s ease,border-color .16s ease,box-shadow .16s ease}
.ws-account:hover{border-color:#93c5fd;background:#f8fbff;box-shadow:0 2px 8px rgba(37,99,235,.08)}
.ws-account:disabled{opacity:.65;cursor:wait}
.ws-avatar{width:42px;height:42px;display:grid;place-items:center;flex:0 0 42px;border:1px solid #dbeafe;border-radius:10px;overflow:hidden;background:#eff6ff;color:#1d4ed8;font-size:16px;font-weight:800}
.ws-avatar img{width:100%;height:100%;object-fit:cover}
.ws-copy{min-width:0;flex:1}
.ws-name{display:block;font-size:13px;line-height:1.35;font-weight:750;color:#111827;overflow-wrap:anywhere}
.ws-email{display:block;margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#6b7280;font-size:11px;line-height:1.35}
.ws-arrow{color:#2563eb;font-size:22px;line-height:1}
.ws-pill{flex:0 0 auto;padding:4px 7px;border:1px solid #bfdbfe;border-radius:999px;background:#eff6ff;color:#1d4ed8;font-size:10px;font-weight:800;letter-spacing:.035em;text-transform:uppercase}
.ws-close{width:32px;height:32px;display:grid;place-items:center;border:1px solid #e5e7eb;border-radius:8px;background:#fff;color:#4b5563;font-size:19px;font-weight:700;cursor:pointer}
.ws-close:hover{background:#f8fafc;color:#111827}
.ws-switching{text-align:center;padding:18px 10px;color:#4b5563;font-size:12px;line-height:1.5}\n.ws-switch-error{margin:0 2px 9px;padding:10px 11px;border:1px solid #fecaca;border-radius:9px;background:#fef2f2;color:#991b1b;font-size:11px;line-height:1.45;font-weight:650}
@media(max-width:600px){.ws-menu-trigger{width:38px;height:38px}.ws-workspace-panel{top:46px;right:0;width:min(300px,calc(100vw - 12px));padding:9px}.ws-account-panel{top:66px;right:6px;width:min(340px,calc(100vw - 12px));max-height:calc(100dvh - 78px);overflow:auto;padding:10px}.ws-head{padding:6px 5px 10px}.ws-account{padding:9px}.ws-avatar{width:40px;height:40px;flex-basis:40px}}`}</style>
    <button type="button" className="ws-menu-trigger" aria-label="Open Work Social menu" aria-expanded={open} onClick={() => setOpen(value => !value)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/></svg></button>
    {open && <div className="ws-workspace-panel" role="menu"><div className="ws-head"><div className="ws-head-copy"><span className="ws-title">Work Social</span><span className="ws-sub">Switch workspace</span></div><div className="ws-actions"><button type="button" className="ws-icon" aria-label="Switch account" title="Switch account" onClick={openAccountSwitcher}>⇄</button><button type="button" className="ws-icon logout" aria-label="Logout" title="Logout" disabled={signingOut} onClick={() => void logout()}>⎋</button></div></div><div className="ws-divider"/>{modules.map(module => <button key={module.id} type="button" className="ws-module" data-active={currentModule === module.id} onClick={() => { closeAll(); onNavigate(module.path); }}><span className="ws-dot"/><span className="ws-label">{module.label}</span>{currentModule === module.id && <span className="ws-check">✓</span>}</button>)}<div className="ws-divider"/>{!appInstalled && <button type="button" className="ws-module" onClick={() => { closeAll(); window.dispatchEvent(new Event('work-social:request-install')); }}><span className="ws-dot" style={{background:'#2563EB'}}/><span className="ws-label">Install Work Social</span><span className="ws-check">↓</span></button>}</div>}
    {accountOpen && <section className="ws-account-panel" aria-label="Switch Account"><div className="ws-head"><div className="ws-head-copy"><span className="ws-title">Switch Account</span><span className="ws-sub">Select a signed-in account</span></div><button type="button" className="ws-close" aria-label="Close account switcher" onClick={closeAll}>×</button></div>{switchError && <div className="ws-switch-error" role="alert">{switchError}</div>}{switching && <div className="ws-switching" role="status" aria-live="polite">{switchStage || 'Switching account…'}</div>}{accounts.length === 0 ? <div className="ws-switching">No other signed-in account is registered on this browser yet.</div> : <div className="ws-tree">{accounts.map(account => <button key={account.id} type="button" className="ws-account" onClick={() => void selectAccount(account)} disabled={switching}><span className="ws-avatar">{account.avatarUrl ? <img src={account.avatarUrl} alt="" /> : nameOf(account).charAt(0).toUpperCase()}</span><span className="ws-copy"><span className="ws-name">{nameOf(account)}</span><span className="ws-email">{account.email}</span></span>{account.id === profileId ? <span className="ws-pill">Current</span> : <span className="ws-arrow">›</span>}</button>)}</div>}</section>}
  </div>;
}
