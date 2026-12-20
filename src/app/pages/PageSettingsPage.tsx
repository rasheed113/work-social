import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { navigate } from '../navigationHistory';
import { supabase } from '../../lib/supabase/client';

type PageSettings = {
  post_approval: boolean;
  reviews_enabled: boolean;
  comments_enabled: boolean;
  who_can_publish: 'owner_only' | 'admin_editor';
  [key: string]: unknown;
};
type PageMember = { id: string; user_id: string; role: 'owner' | 'admin' | 'editor'; display_name: string | null; username: string | null };

type LightSelectOption = { value: string; label: string };
function LightSelect({ value, options, onChange, ariaLabel, className = 'ws-settings-select', style }: {
  value: string; options: LightSelectOption[]; onChange: (value: string) => void;
  ariaLabel: string; className?: string; style?: CSSProperties;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find(option => option.value === value) ?? options[0];
  return <div className="ws-light-select" style={style}>
    <button type="button" className={className + ' ws-light-select-trigger' + (open ? ' is-open' : '')} aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(current => !current)}>
      <span>{selected?.label ?? value}</span><span className="ws-light-select-chevron" aria-hidden="true"/>
    </button>
    {open && <><button type="button" className="ws-light-select-dismiss" aria-label="Close options" onClick={() => setOpen(false)}/>
      <div className="ws-light-select-menu" role="listbox" aria-label={ariaLabel}>
        {options.map(option => <button type="button" role="option" aria-selected={option.value === value} className={'ws-light-select-option' + (option.value === value ? ' is-selected' : '')} key={option.value} onClick={() => { onChange(option.value); setOpen(false); }}>
          <span>{option.label}</span>{option.value === value && <span aria-hidden="true">✓</span>}
        </button>)}
      </div></>}
  </div>;
}

const defaults: PageSettings = {
  post_approval: true,
  reviews_enabled: true,
  comments_enabled: true,
  who_can_publish: 'admin_editor',
};

export function PageSettingsPage({ pageKey, viewerId }: { pageKey: string; viewerId: string }) {
  const [pageId, setPageId] = useState('');
  const [pageName, setPageName] = useState('');
  const [profileCategory, setProfileCategory] = useState('Contractor');
  const [profileBio, setProfileBio] = useState('');
  const [profileLocation, setProfileLocation] = useState('');
  const [profileWhatsapp, setProfileWhatsapp] = useState('');
  const [profileRate, setProfileRate] = useState('');
  const [settings, setSettings] = useState<PageSettings>(defaults);
  const [members, setMembers] = useState<PageMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [memberBusy, setMemberBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    const bySlug = await supabase.from('pages').select('id,owner_id,name,category,bio,location,whatsapp,rate,settings').eq('slug', pageKey).maybeSingle();
    const result = bySlug.data || bySlug.error ? bySlug : await supabase.from('pages').select('id,owner_id,name,category,bio,location,whatsapp,rate,settings').eq('id', pageKey).maybeSingle();
    if (result.error || !result.data) {
      setError('Page not found or unavailable.');
      setLoading(false);
      return;
    }
    if (result.data.owner_id !== viewerId) {
      setError('Only the Page owner can manage settings.');
      setLoading(false);
      return;
    }
    setPageId(result.data.id);
    setPageName(result.data.name);
    setProfileCategory(result.data.category);
    setProfileBio(result.data.bio ?? '');
    setProfileLocation(result.data.location ?? '');
    setProfileWhatsapp(result.data.whatsapp ?? '');
    setProfileRate(result.data.rate === null ? '' : String(result.data.rate));
    setSettings({ ...defaults, ...(result.data.settings as Partial<PageSettings> | null) });
    const memberResult = await supabase.from('page_members').select('id,user_id,role').eq('page_id', result.data.id).order('created_at', { ascending: true });
    if (memberResult.error) setError('Could not load Page roles. Please try again.');
    else {
      const rows = (memberResult.data ?? []) as Array<{ id: string; user_id: string; role: 'owner' | 'admin' | 'editor' }>;
      const profileIds = [...new Set(rows.map(member => member.user_id))];
      const profileResult = profileIds.length
        ? await supabase.from('profiles').select('id,display_name,username').in('id', profileIds)
        : { data: [], error: null };
      if (profileResult.error) setError('Could not load Page member names. Please try again.');
      const profileMap = new Map((profileResult.data ?? []).map(profile => [profile.id, profile]));
      setMembers(rows.map(member => ({
        ...member,
        display_name: profileMap.get(member.user_id)?.display_name ?? null,
        username: profileMap.get(member.user_id)?.username ?? null,
      })));
    }
    setLoading(false);
  };

  useEffect(() => { void load(); }, [pageKey, viewerId]);

  const saveSettings = async () => {
    if (!pageId || saving) return;
    setSaving(true);
    setError('');
    setNotice('');
    const parsedRate = profileRate.trim() ? Number(profileRate) : null;
    if (parsedRate !== null && (!Number.isFinite(parsedRate) || parsedRate < 0)) {
      setError('Enter a valid rate of zero or more.'); setSaving(false); return;
    }
    const { error: saveError } = await supabase.from('pages').update({
      name: pageName.trim(), category: profileCategory, bio: profileBio.trim() || null,
      location: profileLocation.trim() || null, whatsapp: profileWhatsapp.trim() || null,
      rate: parsedRate, settings: { ...settings, who_can_publish: 'admin_editor' },
    }).eq('id', pageId).eq('owner_id', viewerId);
    if (saveError) setError('Could not save Page settings. Please try again.');
    else setNotice('Settings saved.');
    setSaving(false);
  };

  const changeRole = async (member: PageMember, role: 'admin' | 'editor') => {
    if (member.role === 'owner' || memberBusy) return;
    setMemberBusy(true);
    const { error: updateError } = await supabase.from('page_members').update({ role }).eq('id', member.id).eq('page_id', pageId);
    if (updateError) setError('Could not update this Page role.');
    else await load();
    setMemberBusy(false);
  };

  const removeMember = async (member: PageMember) => {
    if (member.role === 'owner' || memberBusy) return;
    if (!window.confirm('Remove this person from the Page?')) return;
    setMemberBusy(true);
    const { error: deleteError } = await supabase.from('page_members').delete().eq('id', member.id).eq('page_id', pageId);
    if (deleteError) setError('Could not remove this Page member.');
    else await load();
    setMemberBusy(false);
  };

  const pageShareUrl = () => window.location.origin + '/pages/' + encodeURIComponent(pageKey);
  const copyPageLink = async () => {
    try {
      await navigator.clipboard.writeText(pageShareUrl());
      setNotice('Page link copied.');
      setError('');
    } catch {
      setError('Could not copy the Page link. Please try again.');
    }
  };
  const sharePageOnWhatsApp = () => {
    const message = 'View ' + pageName + ' on Work Social: ' + pageShareUrl();
    window.open('https://wa.me/?text=' + encodeURIComponent(message), '_blank', 'noopener,noreferrer');
  };

  const deletePage = async () => {
    if (!pageId || !window.confirm('Delete this Page permanently? Its posts, showcase items, followers, reviews and Page roles will also be deleted. This cannot be undone.')) return;
    setSaving(true);
    const { error: deleteError } = await supabase.from('pages').delete().eq('id', pageId).eq('owner_id', viewerId);
    if (deleteError) {
      setError('Could not delete this Page. Please try again.');
      setSaving(false);
      return;
    }
    navigate('/pages');
  };

  const toggle = (key: 'post_approval' | 'reviews_enabled' | 'comments_enabled') =>
    setSettings(current => ({ ...current, [key]: !current[key] }));

  return <main className="ws-page-settings">
    <style>{`
      .ws-page-settings{width:100%;max-width:760px;margin:0 auto;padding:12px 12px 32px;color:#111827;box-sizing:border-box}
      .ws-page-settings *{box-sizing:border-box}
      .ws-settings-head{display:flex;align-items:center;gap:12px;margin-bottom:18px}
      .ws-settings-back{width:44px;height:44px;flex:0 0 44px;border:1px solid #E5E7EB;border-radius:12px;background:#fff;color:#1D4ED8;font-size:24px;cursor:pointer}
      .ws-settings-title{margin:0;font-size:26px;line-height:1.15;font-weight:800}
      .ws-settings-sub{margin:4px 0 0;color:#6B7280;font-size:13px}
      .ws-settings-section{margin:14px 0;padding:15px;border:1px solid #E5E7EB;border-radius:13px;background:#fff}
      .ws-settings-section h2{margin:0 0 12px;font-size:17px}
      .ws-settings-row{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;padding:8px 0;border-bottom:1px solid #F3F4F6}
      .ws-settings-row:last-child{border-bottom:0}
      .ws-settings-label{font-size:14px;font-weight:650}
      .ws-settings-hint{margin:3px 0 0;color:#6B7280;font-size:12px;line-height:1.4}
      .ws-settings-switch{width:48px;height:28px;flex:0 0 48px;border:0;border-radius:999px;background:#D1D5DB;padding:3px;cursor:pointer}
      .ws-settings-switch[aria-checked=true]{background:#2563EB}
      .ws-settings-switch span{display:block;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .15s}
      .ws-settings-switch[aria-checked=true] span{transform:translateX(20px)}
      .ws-settings-select,.ws-settings-input,.ws-settings-textarea{width:100%;min-height:46px;padding:10px 12px;border:1px solid #D1D5DB;border-radius:9px;background:#fff;color:#111827;font-size:16px}
      .ws-settings-textarea{width:100%;min-height:86px;padding:10px 12px;border:1px solid #D1D5DB;border-radius:9px;background:#fff;color:#111827;font-size:16px;resize:vertical}\n      .ws-settings-primary{width:100%;min-height:48px;border:0;border-radius:10px;background:#2563EB;color:#fff;font-size:16px;font-weight:750;cursor:pointer}
      .ws-settings-danger{width:100%;min-height:48px;border:1px solid #FECACA;border-radius:10px;background:#FEF2F2;color:#B91C1C;font-size:16px;font-weight:750;cursor:pointer}
      .ws-settings-member{display:flex;align-items:center;gap:8px;padding:10px 0;border-bottom:1px solid #F3F4F6}
      .ws-page-share-actions{display:grid;gap:9px;margin-top:14px}
      .ws-page-share-button{display:flex;align-items:center;gap:12px;width:100%;min-height:66px;padding:11px 13px;border:1px solid #E5EAF2;border-radius:13px;background:#fff;color:#172033;text-align:left;cursor:pointer}
      .ws-page-share-button:active{background:#F4F8FF}
      .ws-page-share-icon{display:grid;place-items:center;width:40px;height:40px;flex:0 0 40px;border-radius:12px;background:#EFF6FF;color:#2563EB;font-size:22px;font-weight:800}
      .ws-page-share-icon.is-whatsapp{background:#E9F9EF;color:#168447}
      .ws-page-share-button strong,.ws-page-share-button small{display:block}
      .ws-page-share-button strong{font-size:14px;font-weight:750}
      .ws-page-share-button small{margin-top:3px;color:#64748B;font-size:12px}
      .ws-settings-member-id{flex:1;min-width:0;overflow-wrap:anywhere;font-size:12px;color:#4B5563}
      .ws-settings-error{color:#B91C1C;font-size:14px}
      .ws-settings-notice{color:#166534;font-size:14px}
      @media(max-width:420px){.ws-settings-section{padding:12px}.ws-settings-title{font-size:23px}}

      /* Modern light controls across Android and desktop browsers */
      .ws-page-settings{color-scheme:light;background:#F8FAFC;min-height:100dvh;padding:16px 14px 40px}
      .ws-settings-head{padding:14px;border:1px solid #E8EEF8;border-radius:18px;background:linear-gradient(135deg,#fff 0%,#F4F8FF 100%);box-shadow:0 5px 18px rgba(15,23,42,.045)}
      .ws-settings-back{border-color:#DBEAFE;border-radius:14px;background:#EFF6FF}
      .ws-settings-title{font-size:23px;letter-spacing:-.025em}
      .ws-settings-section{padding:18px;border-color:#E7ECF3;border-radius:17px;box-shadow:0 3px 12px rgba(15,23,42,.035)}
      .ws-settings-section h2{font-size:16px;letter-spacing:-.01em;color:#172033}
      .ws-settings-label{display:block;margin:0 0 7px;color:#374151}
      .ws-settings-select,.ws-settings-input,.ws-settings-textarea{min-height:48px;padding:11px 13px;border:1px solid #D9E1EC;border-radius:12px;background-color:#fff;color:#111827;color-scheme:light;font-size:15px;outline:none;transition:border-color .16s,box-shadow .16s}
      .ws-settings-select{appearance:none;-webkit-appearance:none;padding-right:42px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='%236B7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 13px center}
      .ws-light-select{position:relative;width:100%;min-width:0}
      .ws-light-select-trigger{display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;font-family:inherit;cursor:pointer;color:#111827!important;background:#fff!important}
      .ws-light-select-chevron{width:8px;height:8px;flex:0 0 8px;margin:0 3px 3px 10px;border-right:1.8px solid #64748B;border-bottom:1.8px solid #64748B;border-radius:0 0 1px 0;transform:rotate(45deg);transition:transform .18s ease,border-color .18s ease}
      .ws-light-select-trigger:hover .ws-light-select-chevron{border-color:#2563EB}
      .ws-light-select-trigger.is-open .ws-light-select-chevron{margin-bottom:-3px;transform:rotate(225deg);border-color:#2563EB}
      .ws-light-select-trigger:focus-visible{outline:none;border-color:#60A5FA!important;box-shadow:0 0 0 3px #EFF6FF!important}
      .ws-light-select-option:focus-visible{outline:2px solid #93C5FD;outline-offset:-2px}
      .ws-light-select-dismiss{position:fixed;inset:0;z-index:80;border:0;background:transparent;padding:0}
      .ws-light-select-menu{position:absolute;z-index:81;top:calc(100% + 7px);left:0;right:0;max-height:240px;overflow:auto;padding:6px;border:1px solid #DCE5F0;border-radius:13px;background:#fff!important;box-shadow:0 14px 32px rgba(15,23,42,.16);color:#111827!important;color-scheme:light}
      .ws-light-select-option{display:flex;width:100%;min-height:42px;align-items:center;justify-content:space-between;gap:10px;padding:9px 11px;border:0;border-radius:9px;background:#fff!important;color:#273449!important;text-align:left;font-family:inherit;font-size:14px;font-weight:500;cursor:pointer}
      .ws-light-select-option.is-selected{background:#EFF6FF!important;color:#1D4ED8!important;font-weight:700}
      .ws-light-select-option:active{background:#DBEAFE!important}
      .ws-settings-textarea{font-family:inherit!important;font-size:15px!important;line-height:1.6;letter-spacing:normal;color:#172033;padding:13px 14px!important;background:#fff!important;border:1px solid #D9E1EC!important;border-radius:13px!important;box-shadow:inset 0 1px 2px rgba(15,23,42,.025)}
      .ws-settings-textarea::placeholder{color:#94A3B8}
      .ws-settings-textarea:focus{outline:none;border-color:#60A5FA!important;box-shadow:0 0 0 3px #EFF6FF!important}
      .ws-settings-select:focus,.ws-settings-input:focus,.ws-settings-textarea:focus{border-color:#60A5FA;box-shadow:0 0 0 3px #EFF6FF}
      .ws-settings-textarea{min-height:120px;resize:vertical;font-family:inherit!important}
      .ws-settings-primary{min-height:48px;border-radius:12px;background:linear-gradient(135deg,#3478F6,#2563EB);font-size:14px;box-shadow:0 4px 10px rgba(37,99,235,.16)}
      .ws-settings-danger{min-height:44px;border-radius:11px;background:#FFF5F5;font-size:14px}
      .ws-settings-member{gap:9px;padding:12px 0;border-bottom-color:#EEF2F7}
      .ws-settings-member:last-child{border-bottom:0}
      .ws-settings-member-role{flex:0 0 116px}
      .ws-settings-member-role .ws-settings-select{min-height:38px;padding:7px 10px;font-size:13px}
      .ws-settings-member-id{color:#475569;font-weight:600}
      @media(max-width:420px){.ws-page-settings{padding:10px 10px 32px}.ws-settings-head{padding:11px;border-radius:15px}.ws-settings-section{padding:14px;border-radius:15px}.ws-settings-title{font-size:21px}.ws-settings-row{gap:9px}}
    `}</style>
    <header className="ws-settings-head">
      <button className="ws-settings-back" type="button" aria-label="Back to Page" onClick={() => navigate('/pages/' + encodeURIComponent(pageKey))}>‹</button>
      <div style={{flex:1,minWidth:0}}><h1 className="ws-settings-title">Page Settings</h1><p className="ws-settings-sub">{pageName || 'Manage your Page'}</p></div>
      <button className="ws-settings-primary" style={{width:'auto',minWidth:68,padding:'0 13px'}} type="button" disabled={!pageId || saving} onClick={() => void saveSettings()}>{saving ? 'Saving…' : 'Save'}</button>
    </header>
    {loading ? <p role="status">Loading Page settings…</p> : error && !pageId ? <section className="ws-settings-section"><p className="ws-settings-error">{error}</p></section> : <>
      <section className="ws-settings-section">
        <h2>Profile</h2>
        <label className="ws-settings-label" htmlFor="ws-page-name">Page Name</label>
        <input className="ws-settings-input" id="ws-page-name" value={pageName} onChange={event=>setPageName(event.target.value)} maxLength={80}/>
        <label className="ws-settings-label" htmlFor="ws-page-category" style={{display:'block',marginTop:12,marginBottom:7}}>Category</label>
        <LightSelect ariaLabel="Page category" value={profileCategory} onChange={setProfileCategory} options={[{value:'Contractor',label:'Contractor'},{value:'Shop',label:'Shop'},{value:'Job',label:'Job'},{value:'Community',label:'Community'}]}/>
        <label className="ws-settings-label" htmlFor="ws-page-bio" style={{display:'block',marginTop:12,marginBottom:7}}>About</label>
        <textarea className="ws-settings-textarea" id="ws-page-bio" value={profileBio} onChange={event=>setProfileBio(event.target.value)} maxLength={500} placeholder="Write a short introduction about your Page..."/>
        <label className="ws-settings-label" htmlFor="ws-page-city" style={{display:'block',marginTop:12,marginBottom:7}}>City / Area</label>
        <input className="ws-settings-input" id="ws-page-city" value={profileLocation} onChange={event=>setProfileLocation(event.target.value)} maxLength={120}/>
        <label className="ws-settings-label" htmlFor="ws-page-whatsapp" style={{display:'block',marginTop:12,marginBottom:7}}>WhatsApp</label>
        <input className="ws-settings-input" id="ws-page-whatsapp" value={profileWhatsapp} onChange={event=>setProfileWhatsapp(event.target.value)} inputMode="tel" maxLength={30}/>
        <label className="ws-settings-label" htmlFor="ws-page-rate" style={{display:'block',marginTop:12,marginBottom:7}}>Rate</label>
        <input className="ws-settings-input" id="ws-page-rate" value={profileRate} onChange={event=>setProfileRate(event.target.value)} inputMode="decimal" placeholder="Enter rate"/>
      </section>
      <section className="ws-settings-section">
        <h2>Post Settings</h2>
        <div className="ws-settings-row"><div><div className="ws-settings-label">Post Approval</div><p className="ws-settings-hint">New posts wait for owner or admin approval.</p></div><button className="ws-settings-switch" type="button" role="switch" aria-checked={settings.post_approval} onClick={() => toggle('post_approval')}><span/></button></div>
        <div className="ws-settings-row"><div><div className="ws-settings-label">Comments</div><p className="ws-settings-hint">Not active yet. Page comments require a database feature that is outside this no-migration change.</p></div><button className="ws-settings-switch" type="button" role="switch" aria-checked={settings.comments_enabled} disabled aria-label="Comments setting unavailable"><span/></button></div>
        <div className="ws-settings-row"><div><div className="ws-settings-label">Reviews</div><p className="ws-settings-hint">Allow visitors to review this Page.</p></div><button className="ws-settings-switch" type="button" role="switch" aria-checked={settings.reviews_enabled} onClick={() => toggle('reviews_enabled')}><span/></button></div>
      </section>
      <section className="ws-settings-section">
        <h2>Share Your Page</h2>
        <p className="ws-settings-hint">Invite people to view and follow your Page. Page roles are managed separately.</p>
        <div className="ws-page-share-actions">
          <button type="button" className="ws-page-share-button is-copy" onClick={() => void copyPageLink()}>
            <span className="ws-page-share-icon" aria-hidden="true">↗</span><span><strong>Copy Page Link</strong><small>Copy a direct link to your Page</small></span>
          </button>
          <button type="button" className="ws-page-share-button" onClick={sharePageOnWhatsApp}>
            <span className="ws-page-share-icon is-whatsapp" aria-hidden="true">◉</span><span><strong>Share on WhatsApp</strong><small>Send your Page link on WhatsApp</small></span>
          </button>
        </div>
      </section>
      <section className="ws-settings-section">
        <h2>Page Roles</h2>
        <p className="ws-settings-hint">Only the Page owner can change or remove existing Admin and Editor roles. Share your Page link to let people discover and follow it.</p>
        <div style={{marginTop:12}}>
          {members.map(member=><div className="ws-settings-member" key={member.id}>
            <span className="ws-settings-member-id">{member.display_name?.trim() || member.username?.trim() || (member.role === 'owner' ? 'Page Owner' : 'Work Social Member')}</span>
            {member.role==='owner' ? <strong style={{fontSize:12}}>Owner</strong> : <>
              <LightSelect ariaLabel={'Role for '+(member.display_name || member.username || 'member')} className="ws-settings-select ws-settings-member-role" style={{width:116}} value={member.role} onChange={value=>void changeRole(member,value as 'admin'|'editor')} options={[{value:'admin',label:'Admin'},{value:'editor',label:'Editor'}]}/>
              <button type="button" className="ws-settings-danger" style={{width:76,minHeight:38,fontSize:12}} disabled={memberBusy} onClick={()=>void removeMember(member)}>Remove</button>
            </>}
          </div>)}
          {!members.length && <p className="ws-settings-hint">No Page roles found.</p>}
        </div>
      </section>
      <section className="ws-settings-section">
        <h2>Privacy</h2>
        <p className="ws-settings-hint">Public access rules for contact details, follower lists and Page discovery require matching database security policies. Those policies are intentionally unchanged in this PR, so privacy controls are not shown as active settings.</p>
      </section>
      {error && <p className="ws-settings-error" role="alert">{error}</p>}
      {notice && <p className="ws-settings-notice" role="status">{notice}</p>}
      <section className="ws-settings-section" style={{borderColor:'#FECACA',marginTop:20}}>
        <h2 style={{color:'#B91C1C'}}>Danger Zone</h2>
        <p className="ws-settings-hint" style={{marginBottom:12}}>Permanently delete this Page and its associated content.</p>
        <button className="ws-settings-danger" type="button" disabled={saving} onClick={() => void deletePage()}>Delete Page</button>
      </section>
    </>}
  </main>;
}
