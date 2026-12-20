import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase/client';

type PageCategory = 'Contractor' | 'Shop' | 'Job' | 'Community';
interface PageRow {
  id: string; owner_id: string; name: string; slug: string | null; category: PageCategory;
  bio: string | null; profile_photo_url: string | null; location: string | null;
  whatsapp: string | null; created_at: string; is_active: boolean;
}
interface PagesModulePageProps { profileId: string; onNavigate: (path: string) => void; }

const categories: PageCategory[] = ['Contractor', 'Shop', 'Job', 'Community'];

export function PagesModulePage({ profileId, onNavigate }: PagesModulePageProps) {
  const [pages, setPages] = useState<PageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<PageCategory>('Contractor');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [whatsapp, setWhatsapp] = useState('');

  const loadPages = async () => {
    setLoading(true);
    setLoadError('');
    const { data, error: queryError } = await supabase
      .from('pages')
      .select('id, owner_id, name, slug, category, bio, profile_photo_url, location, whatsapp, created_at, is_active')
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    if (queryError) setLoadError(queryError.message);
    else setPages((data ?? []) as PageRow[]);
    setLoading(false);
  };

  useEffect(() => { void loadPages(); }, []);

  const visiblePages = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return pages;
    return pages.filter(page => [page.name, page.category, page.location ?? '', page.bio ?? ''].join(' ').toLocaleLowerCase().includes(term));
  }, [pages, search]);

  const createPage = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    setError('');
    const slug = name.trim().toLocaleLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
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
      setError(insertError.code === '23505' ? 'Is naam ka Page link pehle se mojood hai. Naam thora badal kar try karein.' : insertError.message);
      setSaving(false);
      return;
    }
    setName(''); setBio(''); setLocation(''); setWhatsapp('');
    setShowCreate(false);
    setSaving(false);
    await loadPages();
  };

  const ownPages = visiblePages.filter(page => page.owner_id === profileId);
  const discoverPages = visiblePages.filter(page => page.owner_id !== profileId);

  return <main className="ws-pages" style={{ width: '100%', maxWidth: 900, margin: '0 auto', padding: '18px 14px 36px', boxSizing: 'border-box' }}>
    <style>{`
      .ws-pages{color:#111827}.ws-pages *{box-sizing:border-box}
      .ws-pages-head{display:flex;align-items:center;gap:12px;margin-bottom:18px}
      .ws-pages-back{width:46px;height:46px;flex:0 0 46px;border:1px solid #BFDBFE;border-radius:14px;background:#EFF6FF;color:#1D4ED8;font-size:25px;font-weight:900}
      .ws-pages-title{margin:0;font-size:clamp(25px,5vw,34px);line-height:1.1;font-weight:900;letter-spacing:-.03em}
      .ws-pages-sub{margin:5px 0 0;color:#4B5563;font-size:15px;font-weight:600}
      .ws-pages-create{width:100%;min-height:58px;border:0;border-radius:14px;background:#2563EB;color:#fff;font-size:18px;font-weight:900;box-shadow:0 5px 14px rgba(37,99,235,.18)}
      .ws-pages-input{width:100%;min-height:52px;padding:12px 14px;border:1px solid #D1D5DB;border-radius:11px;background:#fff;color:#111827;font:inherit;font-size:16px}
      .ws-pages-label{display:block;margin:0 0 7px;color:#374151;font-size:15px;font-weight:800}
      .ws-pages-card{display:flex;align-items:center;gap:13px;width:100%;min-height:88px;padding:12px;border:1px solid #E5E7EB;border-radius:15px;background:#fff;text-align:left;color:#111827}
      .ws-pages-avatar{width:60px;height:60px;flex:0 0 60px;display:grid;place-items:center;overflow:hidden;border:2px solid #DBEAFE;border-radius:50%;background:#EFF6FF;color:#1D4ED8;font-size:25px;font-weight:900}
      .ws-pages-avatar img{width:100%;height:100%;object-fit:cover}
      .ws-pages-card-name{display:block;font-size:18px;line-height:1.25;font-weight:900}
      .ws-pages-card-meta{display:block;margin-top:5px;color:#4B5563;font-size:14px;font-weight:650}
      .ws-pages-section{margin:22px 0 10px;font-size:20px;font-weight:900}
      .ws-pages-form{display:grid;gap:14px;margin:14px 0 20px;padding:16px;border:1px solid #BFDBFE;border-radius:16px;background:#F8FBFF}
      .ws-pages-save{min-height:54px;border:0;border-radius:12px;background:#2563EB;color:#fff;font-size:17px;font-weight:900}
      .ws-pages-cancel{min-height:48px;border:1px solid #D1D5DB;border-radius:12px;background:#fff;color:#374151;font-size:16px;font-weight:800}
      @media(max-width:420px){.ws-pages{padding-left:11px;padding-right:11px}.ws-pages-card{min-height:84px}.ws-pages-avatar{width:56px;height:56px;flex-basis:56px}}
    `}</style>
    <header className="ws-pages-head">
      <button className="ws-pages-back" type="button" aria-label="Back to Social Home" onClick={() => onNavigate('/')}>‹</button>
      <div><h1 className="ws-pages-title">Pages</h1><p className="ws-pages-sub">Apna kaam aur business sab ko dikhayein</p></div>
    </header>
    <button className="ws-pages-create" type="button" onClick={() => setShowCreate(value => !value)}>{showCreate ? '×  Form Band Karein' : '+  Create a Page'}</button>
    {showCreate && <form className="ws-pages-form" onSubmit={createPage}>
      <h2 style={{margin:0,fontSize:22,fontWeight:900}}>Naya Page Banayein</h2>
      <div><label className="ws-pages-label" htmlFor="ws-page-name">Page ka naam *</label><input className="ws-pages-input" id="ws-page-name" value={name} onChange={event=>setName(event.target.value)} placeholder="Misal: Ali Garments" maxLength={80} required /></div>
      <div><label className="ws-pages-label" htmlFor="ws-page-category">Page kis cheez ka hai?</label><select className="ws-pages-input" id="ws-page-category" value={category} onChange={event=>setCategory(event.target.value as PageCategory)}>{categories.map(item=><option key={item} value={item}>{item}</option>)}</select></div>
      <div><label className="ws-pages-label" htmlFor="ws-page-bio">Chhoti si maloomat</label><textarea className="ws-pages-input" id="ws-page-bio" value={bio} onChange={event=>setBio(event.target.value)} placeholder="Aap kya kaam karte hain?" rows={3} maxLength={500} style={{height:'auto',resize:'vertical'}} /></div>
      <div><label className="ws-pages-label" htmlFor="ws-page-location">Shehar / ilaqa</label><input className="ws-pages-input" id="ws-page-location" value={location} onChange={event=>setLocation(event.target.value)} placeholder="Misal: Karachi" maxLength={120} /></div>
      <div><label className="ws-pages-label" htmlFor="ws-page-whatsapp">WhatsApp number</label><input className="ws-pages-input" id="ws-page-whatsapp" value={whatsapp} onChange={event=>setWhatsapp(event.target.value)} placeholder="03XXXXXXXXX" inputMode="tel" maxLength={30} /></div>
      {error && <p role="alert" style={{margin:0,color:'#B91C1C',fontSize:14,fontWeight:700}}>{error}</p>}
      <button className="ws-pages-save" type="submit" disabled={saving}>{saving ? 'Page ban raha hai…' : 'Page Create Karein'}</button>
      <button className="ws-pages-cancel" type="button" onClick={()=>{setShowCreate(false);setError('')}}>Cancel</button>
    </form>}
    <label className="ws-pages-label" htmlFor="ws-pages-search" style={{marginTop:18}}>Pages dhoondein</label>
    <input className="ws-pages-input" id="ws-pages-search" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Naam, category ya shehar..." />
    {loading ? <p role="status" style={{padding:20,textAlign:'center',fontSize:16}}>Pages load ho rahe hain…</p> : loadError ? <div role="alert" style={{marginTop:14,padding:14,border:'1px solid #FECACA',borderRadius:12,background:'#FEF2F2',color:'#991B1B'}}>Pages load nahi ho sake: {loadError}<button type="button" onClick={()=>void loadPages()} style={{display:'block',marginTop:10,minHeight:44,padding:'0 16px',border:0,borderRadius:9,background:'#2563EB',color:'#fff',fontWeight:800}}>Dobara Koshish Karein</button></div> : <>
      <h2 className="ws-pages-section">Mere Pages ({ownPages.length})</h2>
      {ownPages.length ? <div style={{display:'grid',gap:9}}>{ownPages.map(page=><article className="ws-pages-card" key={page.id}><span className="ws-pages-avatar">{page.profile_photo_url ? <img src={page.profile_photo_url} alt="" /> : page.name.charAt(0).toUpperCase()}</span><span style={{minWidth:0,flex:1}}><strong className="ws-pages-card-name">{page.name}</strong><small className="ws-pages-card-meta">{page.category}{page.location ? ` · ${page.location}` : ''}</small></span><span aria-hidden="true" style={{fontSize:25,color:'#2563EB'}}>›</span></article>)}</div> : <p style={{padding:'16px 14px',border:'1px dashed #BFDBFE',borderRadius:12,color:'#4B5563',fontSize:15}}>Abhi aapka koi Page nahi. Upar “Create a Page” dabayein.</p>}
      <h2 className="ws-pages-section">Explore Pages ({discoverPages.length})</h2>
      {discoverPages.length ? <div style={{display:'grid',gap:9}}>{discoverPages.map(page=><article className="ws-pages-card" key={page.id}><span className="ws-pages-avatar">{page.profile_photo_url ? <img src={page.profile_photo_url} alt="" /> : page.name.charAt(0).toUpperCase()}</span><span style={{minWidth:0,flex:1}}><strong className="ws-pages-card-name">{page.name}</strong><small className="ws-pages-card-meta">{page.category}{page.location ? ` · ${page.location}` : ''}</small></span><span aria-hidden="true" style={{fontSize:25,color:'#2563EB'}}>›</span></article>)}</div> : <p style={{padding:'12px 0',color:'#6B7280',fontSize:14}}>Filhal koi aur public Page nahi mila.</p>}
    </>}
  </main>;
}
