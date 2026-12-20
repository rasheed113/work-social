import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { supabase } from '../../lib/supabase/client';

type PageCategory = 'Contractor' | 'Shop' | 'Job' | 'Community';
interface PageRow {
  id: string; owner_id: string; name: string; slug: string | null; category: PageCategory;
  bio: string | null; profile_photo_url: string | null; location: string | null;
  whatsapp: string | null; created_at: string; is_active: boolean;
}
interface PagesModulePageProps { profileId: string; onNavigate: (path: string) => void; }

const categories: PageCategory[] = ['Contractor', 'Shop', 'Job', 'Community'];
const MIGRATION_PENDING_MESSAGE = 'Pages table not available yet. Migration pending. Please try after PR #283 is merged.';

function isMissingPagesTable(error: { code?: string; message?: string } | null | undefined) {
  const message = error?.message?.toLowerCase() ?? '';
  return error?.code === 'PGRST205'
    || error?.code === '42P01'
    || (message.includes("could not find the table") && message.includes('public.pages'))
    || (message.includes('schema cache') && message.includes('pages'));
}

function FlagIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 21V4"/><path d="M5 4c5-3 9 3 14 0v11c-5 3-9-3-14 0"/></svg>;
}
function ChevronLeftIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>;
}
function SearchIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>;
}
function PlusIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>;
}

export function PagesModulePage({ profileId, onNavigate }: PagesModulePageProps) {
  const [pages, setPages] = useState<PageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<PageCategory>('Contractor');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const myPagesRef = useRef<HTMLElement>(null);

  const loadPages = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const { data, error: queryError } = await supabase
        .from('pages')
        .select('id, owner_id, name, slug, category, bio, profile_photo_url, location, whatsapp, created_at, is_active')
        .eq('is_active', true)
        .order('created_at', { ascending: false });
      if (queryError) {
        setLoadError(isMissingPagesTable(queryError) ? MIGRATION_PENDING_MESSAGE : 'Could not load Pages. Please try again.');
        return;
      }
      setPages((data ?? []) as PageRow[]);
    } catch {
      setLoadError('Could not load Pages. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadPages(); }, []);

  const visiblePages = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return pages;
    return pages.filter(page => [page.name, page.category, page.location ?? '', page.bio ?? ''].join(' ').toLocaleLowerCase().includes(term));
  }, [pages, search]);

  const createPage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    setSuccess('');
    const slug = name.trim().toLocaleLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    try {
      const { error: insertError } = await supabase.from('pages').insert({
        owner_id: profileId,
        name: name.trim(),
        slug: slug || null,
        category,
        bio: bio.trim() || null,
        location: location.trim() || null,
        whatsapp: whatsapp.trim() || null,
      });
      if (insertError) {
        if (isMissingPagesTable(insertError)) setError(MIGRATION_PENDING_MESSAGE);
        else if (insertError.code === '23505') setError('A Page with this name or link already exists. Please choose another name.');
        else setError('Could not create Page. Please try again.');
        return;
      }
      setName('');
      setCategory('Contractor');
      setBio('');
      setLocation('');
      setWhatsapp('');
      setShowCreate(false);
      setSearch('');
      setSuccess('Page created successfully');
      await loadPages();
      window.requestAnimationFrame(() => myPagesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } catch {
      setError('Could not create Page. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const ownPages = visiblePages.filter(page => page.owner_id === profileId);
  const discoverPages = visiblePages.filter(page => page.owner_id !== profileId);

  return <main className="ws-pages" style={{ width: '100%', maxWidth: 900, margin: '0 auto', padding: '12px 12px 24px', boxSizing: 'border-box' }}>
    <style>{`
      .ws-pages{color:#111827}.ws-pages *{box-sizing:border-box}
      .ws-pages-head{display:flex;align-items:center;gap:10px;margin-bottom:12px}
      .ws-pages-back{width:42px;height:42px;flex:0 0 42px;display:grid;place-items:center;border:1px solid #BFDBFE;border-radius:10px;background:#EFF6FF;color:#1D4ED8;cursor:pointer}
      .ws-pages-title{margin:0;font-size:28px;line-height:1.15;font-weight:800;letter-spacing:-.02em}
      .ws-pages-sub{margin:3px 0 0;color:#4B5563;font-size:14px;font-weight:500}
      .ws-pages-create{width:100%;min-height:48px;display:flex;align-items:center;justify-content:center;gap:8px;padding:14px;border:0;border-radius:10px;background:#2563EB;color:#fff;font-size:16px;font-weight:700;cursor:pointer}
      .ws-pages-create:disabled,.ws-pages-save:disabled{opacity:.65;cursor:wait}
      .ws-pages-input{width:100%;min-height:46px;padding:12px;border:1px solid #D1D5DB;border-radius:10px;background:#fff;color:#111827;font-size:16px;line-height:1.35}
      .ws-pages-label{display:block;margin:0 0 5px;color:#333;font-size:14px;font-weight:600}
      .ws-pages-search-wrap{position:relative;margin-top:14px}
      .ws-pages-search-icon{position:absolute;left:12px;top:50%;display:grid;place-items:center;transform:translateY(-50%);color:#6B7280;pointer-events:none}
      .ws-pages-search{padding-left:40px}
      .ws-pages-card{display:flex;align-items:center;gap:11px;width:100%;min-height:72px;padding:10px;border:1px solid #E5E7EB;border-radius:12px;background:#fff;text-align:left;color:#111827}
      .ws-pages-avatar{width:52px;height:52px;flex:0 0 52px;display:grid;place-items:center;overflow:hidden;border:2px solid #DBEAFE;border-radius:50%;background:#EFF6FF;color:#1D4ED8;font-size:22px;font-weight:800}
      .ws-pages-avatar img{width:100%;height:100%;object-fit:cover}
      .ws-pages-card-name{display:block;font-size:16px;line-height:1.25;font-weight:750}
      .ws-pages-card-meta{display:block;margin-top:3px;color:#4B5563;font-size:13px;font-weight:500}
      .ws-pages-section{margin:16px 0 8px;font-size:20px;line-height:1.25;font-weight:700}
      .ws-pages-form{display:grid;gap:10px;margin:12px 0 14px;padding:12px;border:1px solid #BFDBFE;border-radius:12px;background:#F8FBFF}
      .ws-pages-form-title{margin:0;font-size:20px;line-height:1.25;font-weight:700}
      .ws-pages-save{min-height:48px;padding:14px;border:0;border-radius:10px;background:#2563EB;color:#fff;font-size:16px;font-weight:700;cursor:pointer}
      .ws-pages-cancel{min-height:44px;padding:12px;border:1px solid #D1D5DB;border-radius:10px;background:#fff;color:#374151;font-size:16px;font-weight:600;cursor:pointer}
      .ws-pages-error{margin:0;color:#B91C1C;font-size:14px;line-height:1.45;font-weight:600}
      .ws-pages-notice{margin:10px 0;padding:10px 12px;border:1px solid #BBF7D0;border-radius:10px;background:#F0FDF4;color:#166534;font-size:14px;font-weight:600}
      .ws-pages-empty{margin:0;padding:12px;border:1px dashed #BFDBFE;border-radius:10px;color:#4B5563;font-size:14px;line-height:1.45}
      @media(max-width:420px){.ws-pages{padding-left:10px;padding-right:10px}.ws-pages-form{gap:9px;padding:11px}.ws-pages-card{min-height:68px}.ws-pages-avatar{width:48px;height:48px;flex-basis:48px}}
    `}</style>
    <header className="ws-pages-head">
      <button className="ws-pages-back" type="button" aria-label="Back to Social Home" onClick={() => onNavigate('/')}><ChevronLeftIcon /></button>
      <div><h1 className="ws-pages-title">Pages</h1><p className="ws-pages-sub">Showcase your work and business to everyone</p></div>
    </header>
    <button className="ws-pages-create" type="button" onClick={() => { setShowCreate(value => !value); setError(''); }}>
      {showCreate ? 'Close Form' : <><PlusIcon />Create a Page</>}
    </button>
    {success && <p className="ws-pages-notice" role="status">{success}</p>}
    {showCreate && <form className="ws-pages-form" onSubmit={createPage}>
      <h2 className="ws-pages-form-title">Create New Page</h2>
      <div><label className="ws-pages-label" htmlFor="ws-page-name">Page Name *</label><input className="ws-pages-input" id="ws-page-name" value={name} onChange={event=>setName(event.target.value)} placeholder="e.g. Ali Garments" maxLength={80} required /></div>
      <div><label className="ws-pages-label" htmlFor="ws-page-category">Page Category</label><select className="ws-pages-input" id="ws-page-category" value={category} onChange={event=>setCategory(event.target.value as PageCategory)}>{categories.map(item=><option key={item} value={item}>{item}</option>)}</select></div>
      <div><label className="ws-pages-label" htmlFor="ws-page-bio">About</label><textarea className="ws-pages-input" id="ws-page-bio" value={bio} onChange={event=>setBio(event.target.value)} placeholder="What work do you do? e.g. Stitching, Construction" rows={2} maxLength={500} style={{height:'auto',resize:'vertical'}} /></div>
      <div><label className="ws-pages-label" htmlFor="ws-page-location">City / Area</label><input className="ws-pages-input" id="ws-page-location" value={location} onChange={event=>setLocation(event.target.value)} placeholder="e.g. Karachi" maxLength={120} /></div>
      <div><label className="ws-pages-label" htmlFor="ws-page-whatsapp">WhatsApp Number</label><input className="ws-pages-input" id="ws-page-whatsapp" value={whatsapp} onChange={event=>setWhatsapp(event.target.value)} placeholder="03XXXXXXXXX" inputMode="tel" maxLength={30} /></div>
      {error && <p className="ws-pages-error" role="alert">{error}</p>}
      <button className="ws-pages-save" type="submit" disabled={saving}>{saving ? 'Creating…' : 'Create Page'}</button>
      <button className="ws-pages-cancel" type="button" onClick={()=>{setShowCreate(false);setError('');}}>Cancel</button>
    </form>}
    <div className="ws-pages-search-wrap">
      <label className="ws-pages-label" htmlFor="ws-pages-search">Search Pages</label>
      <span className="ws-pages-search-icon"><SearchIcon /></span>
      <input className="ws-pages-input ws-pages-search" id="ws-pages-search" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search by name, category or city" />
    </div>
    {loading ? <p role="status" style={{padding:14,textAlign:'center',fontSize:14}}>Loading Pages…</p> : loadError ? <div role="alert" style={{marginTop:12,padding:12,border:'1px solid #FECACA',borderRadius:10,background:'#FEF2F2',color:'#991B1B'}}>
      <p className="ws-pages-error">Could not load Pages</p>
      {loadError === MIGRATION_PENDING_MESSAGE && <p className="ws-pages-error" style={{marginTop:5}}>{MIGRATION_PENDING_MESSAGE}</p>}
      <button type="button" onClick={()=>void loadPages()} style={{display:'block',marginTop:9,minHeight:42,padding:'12px 14px',border:0,borderRadius:9,background:'#2563EB',color:'#fff',fontSize:16,fontWeight:600}}>Try Again</button>
    </div> : <>
      <section id="ws-my-pages" ref={myPagesRef}>
        <h2 className="ws-pages-section">My Pages ({ownPages.length})</h2>
        {ownPages.length ? <div style={{display:'grid',gap:8}}>{ownPages.map(page=><article className="ws-pages-card" key={page.id}><span className="ws-pages-avatar">{page.profile_photo_url ? <img src={page.profile_photo_url} alt="" /> : page.name.charAt(0).toUpperCase()}</span><span style={{minWidth:0,flex:1}}><strong className="ws-pages-card-name">{page.name}</strong><small className="ws-pages-card-meta">{page.category}{page.location ? ` · ${page.location}` : ''}</small></span></article>)}</div> : <p className="ws-pages-empty">You have not created a Page yet. Select “Create a Page” above to get started.</p>}
      </section>
      <section>
        <h2 className="ws-pages-section">Explore Pages ({discoverPages.length})</h2>
        {discoverPages.length ? <div style={{display:'grid',gap:8}}>{discoverPages.map(page=><article className="ws-pages-card" key={page.id}><span className="ws-pages-avatar">{page.profile_photo_url ? <img src={page.profile_photo_url} alt="" /> : page.name.charAt(0).toUpperCase()}</span><span style={{minWidth:0,flex:1}}><strong className="ws-pages-card-name">{page.name}</strong><small className="ws-pages-card-meta">{page.category}{page.location ? ` · ${page.location}` : ''}</small></span></article>)}</div> : <p className="ws-pages-empty">No other public Pages found yet.</p>}
      </section>
    </>}
  </main>;
}
