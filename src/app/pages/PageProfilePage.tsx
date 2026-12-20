import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { goBack } from '../navigationHistory';
import { supabase } from '../../lib/supabase/client';

type PageRecord = {
  id: string; owner_id: string; name: string; slug: string | null; category: string;
  bio: string | null; profile_photo_url: string | null; cover_photo_url: string | null;
  location: string | null; whatsapp: string | null; rate: number | null;
  settings: { reviews_enabled?: boolean } | null;
};
type Tab = 'Posts' | 'Showcase' | 'Reviews' | 'About';

const tabs: Tab[] = ['Posts', 'Showcase', 'Reviews', 'About'];

function formatRate(rate: number | null) {
  if (rate === null || !Number.isFinite(Number(rate))) return 'Not provided';
  return new Intl.NumberFormat('en-PK', { maximumFractionDigits: 2 }).format(Number(rate));
}

export function PageProfilePage({ pageKey, viewerId }: { pageKey: string; viewerId: string }) {
  const [page, setPage] = useState<PageRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [tab, setTab] = useState<Tab>('Posts');
  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [posts, setPosts] = useState<Array<{id:string;content:string;media_urls:string[];created_at:string}>>([]);
  const [showcase, setShowcase] = useState<Array<{id:string;title:string;description:string|null;image_url:string|null;price:number|null}>>([]);
  const [reviews, setReviews] = useState<Array<{id:string;rating:number;comment:string|null;created_at:string}>>([]);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState('');
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('Contractor');
  const [editBio, setEditBio] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editWhatsapp, setEditWhatsapp] = useState('');
  const [editRate, setEditRate] = useState('');
  const [photoViewer, setPhotoViewer] = useState<{ kind: 'profile' | 'cover'; url: string } | null>(null);
  const [photoBusy, setPhotoBusy] = useState<'profile' | 'cover' | null>(null);
  const [photoMessage, setPhotoMessage] = useState('');
  const profilePhotoInput = useRef<HTMLInputElement>(null);
  const coverPhotoInput = useRef<HTMLInputElement>(null);

  const loadPage = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const columns = 'id,owner_id,name,slug,category,bio,profile_photo_url,cover_photo_url,location,whatsapp,rate,settings';
      let result = await supabase.from('pages').select(columns).eq('slug', pageKey).maybeSingle<PageRecord>();
      if (!result.data && !result.error) {
        result = await supabase.from('pages').select(columns).eq('id', pageKey).maybeSingle<PageRecord>();
      }
      if (result.error || !result.data) {
        setPage(null);
        setLoadError('Page not found');
        return;
      }
      const loaded = result.data;
      setPage(loaded);
      setEditName(loaded.name);
      setEditCategory(loaded.category);
      setEditBio(loaded.bio ?? '');
      setEditCity(loaded.location ?? '');
      setEditWhatsapp(loaded.whatsapp ?? '');
      setEditRate(loaded.rate === null ? '' : String(loaded.rate));

      const [followerResult, followResult, postResult, showcaseResult, reviewResult] = await Promise.all([
        supabase.from('page_followers').select('id', { count: 'exact', head: true }).eq('page_id', loaded.id),
        supabase.from('page_followers').select('id').eq('page_id', loaded.id).eq('user_id', viewerId).maybeSingle(),
        supabase.from('page_posts').select('id,content,media_urls,created_at').eq('page_id', loaded.id).in('status', ['approved', 'published']).order('created_at', { ascending: false }),
        supabase.from('page_showcase').select('id,title,description,image_url,price').eq('page_id', loaded.id).order('created_at', { ascending: false }),
        supabase.from('page_reviews').select('id,rating,comment,created_at').eq('page_id', loaded.id).order('created_at', { ascending: false }),
      ]);
      setFollowers(followerResult.count ?? 0);
      setFollowing(Boolean(followResult.data));
      setPosts((postResult.data ?? []) as typeof posts);
      setShowcase((showcaseResult.data ?? []) as typeof showcase);
      setReviews((reviewResult.data ?? []) as typeof reviews);
    } catch {
      setPage(null);
      setLoadError('Page not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadPage(); }, [pageKey, viewerId]);

  const isOwner = page?.owner_id === viewerId;
  const toggleFollow = async () => {
    if (!page || isOwner || followBusy) return;
    setFollowBusy(true);
    try {
      if (following) {
        const { error } = await supabase.from('page_followers').delete().eq('page_id', page.id).eq('user_id', viewerId);
        if (error) throw error;
        setFollowing(false);
        setFollowers(value => Math.max(0, value - 1));
      } else {
        const { error } = await supabase.from('page_followers').insert({ page_id: page.id, user_id: viewerId });
        if (error) throw error;
        setFollowing(true);
        setFollowers(value => value + 1);
      }
    } catch {
      setLoadError('Could not update follow status. Please try again.');
    } finally {
      setFollowBusy(false);
    }
  };

  const savePage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!page || !isOwner || saving) return;
    setSaving(true);
    setEditError('');
    const parsedRate = editRate.trim() ? Number(editRate) : null;
    if (parsedRate !== null && (!Number.isFinite(parsedRate) || parsedRate < 0)) {
      setEditError('Enter a valid rate of zero or more.');
      setSaving(false);
      return;
    }
    const { error } = await supabase.from('pages').update({
      name: editName.trim(), category: editCategory, bio: editBio.trim() || null,
      location: editCity.trim() || null, whatsapp: editWhatsapp.trim() || null, rate: parsedRate,
    }).eq('id', page.id).eq('owner_id', viewerId);
    if (error) setEditError('Could not save Page details. Please try again.');
    else { setEditing(false); await loadPage(); }
    setSaving(false);
  };

  const uploadPagePhoto = async (kind: 'profile' | 'cover', event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file || !page || !isOwner || photoBusy) return;
    setPhotoMessage('');
    if (!file.type.startsWith('image/')) { setPhotoMessage('Choose a valid image file.'); return; }
    if (file.size > 10 * 1024 * 1024) { setPhotoMessage('Image must be 10 MB or smaller.'); return; }
    setPhotoBusy(kind);
    let uploadedPath = '';
    try {
      const extension = file.type === 'image/jpeg' ? 'jpg' : (file.type.split('/')[1] || 'jpg').replace(/[^a-z0-9]/gi, '');
      uploadedPath = viewerId + '/pages/' + page.id + '/' + kind + '-' + crypto.randomUUID() + '.' + extension;
      const { error: uploadError } = await supabase.storage.from('avatars').upload(uploadedPath, file, { contentType: file.type, cacheControl: '31536000', upsert: false });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from('avatars').getPublicUrl(uploadedPath);
      const column = kind === 'profile' ? 'profile_photo_url' : 'cover_photo_url';
      const { error: updateError } = await supabase.from('pages').update({ [column]: data.publicUrl }).eq('id', page.id).eq('owner_id', viewerId);
      if (updateError) { await supabase.storage.from('avatars').remove([uploadedPath]); throw updateError; }
      setPage(current => current ? { ...current, [column]: data.publicUrl } : current);
      setPhotoMessage(kind === 'profile' ? 'Profile photo updated.' : 'Cover photo updated.');
    } catch (error) { setPhotoMessage(error instanceof Error ? error.message : 'Photo upload failed. Please try again.'); }
    finally { setPhotoBusy(null); }
  };
  const whatsappHref = page?.whatsapp ? 'https://wa.me/' + page.whatsapp.replace(/\\D/g, '') : '';

  return <main className="ws-page-profile">
    <style>{`
      .ws-page-profile{width:100%;max-width:900px;margin:0 auto;padding:12px 12px 28px;color:#111827;box-sizing:border-box}
      .ws-page-profile *{box-sizing:border-box}
      .ws-profile-back{width:44px;height:44px;display:grid;place-items:center;border:1px solid #E5E7EB;border-radius:12px;background:#fff;color:#1D4ED8;font-size:23px;cursor:pointer}
      .ws-profile-back:hover{background:#F3F4F6}
      .ws-profile-cover{position:relative;height:190px;margin-top:12px;overflow:hidden;border-radius:16px;background:linear-gradient(135deg,#DBEAFE,#EFF6FF 55%,#E5E7EB)}
      .ws-photo-frame{position:relative;width:100%;height:100%;padding:0;border:0;background:transparent;display:block;cursor:zoom-in}
      .ws-photo-frame img{width:100%;height:100%;object-fit:cover;display:block}
      .ws-photo-edit{position:absolute;right:8px;bottom:8px;width:28px;height:28px;display:grid;place-items:center;padding:0;border:0;border-radius:0;background:transparent;color:#fff;box-shadow:none;cursor:pointer;z-index:2}
      .ws-photo-edit svg{width:20px;height:20px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.85))}
      .ws-profile-avatar{position:relative;padding:0;cursor:zoom-in}
      .ws-profile-avatar .ws-photo-edit{right:3px;bottom:3px;width:24px;height:24px;border:0;border-radius:0;background:transparent;color:#fff;box-shadow:none}
      .ws-profile-avatar .ws-photo-edit svg{width:18px;height:18px}
      .ws-photo-viewer{position:fixed;inset:0;z-index:3000;display:grid;place-items:center;padding:22px;background:rgba(3,7,18,.94)}
      .ws-photo-viewer img{display:block;max-width:100%;max-height:calc(100dvh - 60px);object-fit:contain;border-radius:8px}
      .ws-photo-viewer-close{position:absolute;top:max(16px,env(safe-area-inset-top));right:16px;width:44px;height:44px;display:grid;place-items:center;border:1px solid rgba(255,255,255,.3);border-radius:50%;background:rgba(255,255,255,.12);color:#fff;cursor:pointer}
      .ws-photo-feedback{margin:8px 4px;color:#1D4ED8;font-size:13px;font-weight:650}
      .ws-profile-cover img{width:100%;height:100%;object-fit:cover;display:block}
      .ws-profile-identity{position:relative;display:flex;align-items:flex-end;gap:13px;padding:0 14px;margin-top:-42px}
      .ws-profile-avatar{width:104px;height:104px;flex:0 0 104px;overflow:hidden;border:5px solid #fff;border-radius:50%;background:#EFF6FF;color:#1D4ED8;display:grid;place-items:center;font-size:38px;font-weight:800;box-shadow:0 2px 8px rgba(17,24,39,.12)}
      .ws-profile-avatar img{width:100%;height:100%;object-fit:cover}
      .ws-profile-heading{min-width:0;flex:1;padding:0 0 7px}
      .ws-profile-name{margin:0;color:#111827;font-size:23px;line-height:1.15;font-weight:800;overflow-wrap:anywhere}
      .ws-profile-category{display:block;margin-top:5px;color:#6B7280;font-size:13px;font-weight:600}
      .ws-profile-actions{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0;padding:0 4px}
      .ws-profile-action{min-height:42px;padding:9px 14px;border:1px solid #BFDBFE;border-radius:9px;background:#EFF6FF;color:#1D4ED8;font-size:13px;font-weight:750;cursor:pointer}
      .ws-profile-action.primary{border-color:#2563EB;background:#2563EB;color:#fff}
      .ws-profile-stats{display:flex;gap:18px;flex-wrap:wrap;margin:5px 4px 16px;color:#4B5563;font-size:13px}
      .ws-profile-stats strong{color:#111827;font-size:15px}
      .ws-profile-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:5px;border:1px solid #E5E7EB;border-radius:12px;background:#F8F9FA}
      .ws-profile-tab{min-width:0;min-height:42px;padding:7px 3px;border:0;border-radius:8px;background:transparent;color:#4B5563;font-size:12px;font-weight:750;cursor:pointer}
      .ws-profile-tab[aria-selected=true]{background:#fff;color:#1D4ED8;box-shadow:0 1px 4px rgba(17,24,39,.1)}
      .ws-profile-panel{margin-top:14px;padding:15px;border:1px solid #E5E7EB;border-radius:13px;background:#fff}
      .ws-profile-panel h2{margin:0 0 10px;font-size:17px;line-height:1.3}
      .ws-profile-muted{margin:0;color:#6B7280;font-size:14px;line-height:1.55}
      .ws-profile-item{padding:12px 0;border-bottom:1px solid #F3F4F6}
      .ws-profile-item:last-child{border-bottom:0}
      .ws-profile-item p{margin:5px 0 0;color:#4B5563;font-size:14px;line-height:1.5;white-space:pre-wrap}
      .ws-profile-image{display:block;width:100%;max-height:280px;object-fit:cover;border-radius:10px;margin-top:9px}
      .ws-profile-edit{display:grid;gap:12px;margin-top:12px;padding:14px;border:1px solid #BFDBFE;border-radius:12px;background:#F8FBFF}
      .ws-profile-edit label{display:grid;gap:6px;color:#374151;font-size:13px;font-weight:650}
      .ws-profile-edit input,.ws-profile-edit textarea,.ws-profile-edit select{width:100%;min-height:44px;padding:10px;border:1px solid #D1D5DB;border-radius:9px;background:#fff;color:#111827;font:inherit}
      .ws-profile-edit textarea{min-height:80px;resize:vertical}
      @media(max-width:420px){.ws-profile-cover{height:150px}.ws-profile-avatar{width:86px;height:86px;flex-basis:86px}.ws-profile-identity{gap:9px;padding:0 8px;margin-top:-34px}.ws-profile-name{font-size:19px}.ws-profile-category{font-size:12px}.ws-profile-actions{margin-top:12px}.ws-profile-tab{font-size:11px}.ws-profile-panel{padding:12px}}
    `}</style>
    <button className="ws-profile-back" type="button" aria-label="Back to Pages" onClick={() => goBack('/pages')}>‹</button>
    {loading ? <p className="ws-profile-muted" role="status">Loading Page…</p> : !page ? <section className="ws-profile-panel" role="alert"><h2>Page not found</h2><p className="ws-profile-muted">{loadError || 'This Page is unavailable or may have been removed.'}</p><button className="ws-profile-action" type="button" onClick={() => goBack('/pages')}>Back to Pages</button></section> : <>
      <div className="ws-profile-cover">
        {page.cover_photo_url ? <button className="ws-photo-frame" type="button" onClick={() => setPhotoViewer({ kind: 'cover', url: page.cover_photo_url! })} aria-label="View cover photo full screen"><img src={page.cover_photo_url} alt={page.name + ' cover'} /></button> : <button className="ws-photo-frame" type="button" onClick={() => isOwner && coverPhotoInput.current?.click()} aria-label="Add cover photo"><span style={{display:'grid',height:'100%',placeItems:'center',color:'#1D4ED8',fontWeight:700}}>Add a cover photo</span></button>}
        {isOwner && <button className="ws-photo-edit" type="button" aria-label="Edit cover photo" title="Upload cover photo" onClick={() => coverPhotoInput.current?.click()}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button>}
      </div>
      <div className="ws-profile-identity">
        <div className="ws-profile-avatar">
          <button className="ws-photo-frame" type="button" onClick={() => page.profile_photo_url && setPhotoViewer({ kind: 'profile', url: page.profile_photo_url })} aria-label={page.profile_photo_url ? 'View profile photo full screen' : 'Profile photo'}>{page.profile_photo_url ? <img src={page.profile_photo_url} alt={page.name} /> : page.name.charAt(0).toUpperCase()}</button>
          {isOwner && <button className="ws-photo-edit" type="button" aria-label="Edit profile photo" title="Upload profile photo" onClick={() => profilePhotoInput.current?.click()}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button>}
        </div>
        <div className="ws-profile-heading"><h1 className="ws-profile-name">{page.name}</h1><span className="ws-profile-category">{page.category}</span></div>
      </div>
      {isOwner && <>
        <input ref={profilePhotoInput} type="file" accept="image/*" hidden onChange={event => void uploadPagePhoto('profile', event)} />
        <input ref={coverPhotoInput} type="file" accept="image/*" hidden onChange={event => void uploadPagePhoto('cover', event)} />
      </>}
      {photoBusy && <p className="ws-photo-feedback" role="status">Uploading {photoBusy === 'profile' ? 'profile' : 'cover'} photo…</p>}
      {photoMessage && <p className="ws-photo-feedback" role="status">{photoMessage}</p>}
      <div className="ws-profile-actions">
        {isOwner ? <button className="ws-profile-action primary" type="button" onClick={() => setEditing(value => !value)}>{editing ? 'Close Settings' : 'Edit Page / Settings'}</button> : <button className="ws-profile-action primary" type="button" disabled={followBusy} onClick={() => void toggleFollow()}>{followBusy ? 'Please wait…' : following ? 'Unfollow' : 'Follow'}</button>}
        {whatsappHref && <a className="ws-profile-action" href={whatsappHref} target="_blank" rel="noopener noreferrer" style={{textDecoration:'none',display:'inline-flex',alignItems:'center'}}>WhatsApp</a>}
      </div>
      <div className="ws-profile-stats"><span><strong>{followers}</strong> Followers</span><span><strong>{page.rate === null ? '—' : formatRate(page.rate)}</strong> Rate</span>{page.location && <span>{page.location}</span>}</div>
      {editing && isOwner && <form className="ws-profile-edit" onSubmit={savePage}>
        <label>Page Name<input value={editName} onChange={event=>setEditName(event.target.value)} required maxLength={80}/></label>
        <label>Category<select value={editCategory} onChange={event=>setEditCategory(event.target.value)}><option>Contractor</option><option>Shop</option><option>Job</option><option>Community</option></select></label>
        <label>About<textarea value={editBio} onChange={event=>setEditBio(event.target.value)} maxLength={500}/></label>
        <label>City<input value={editCity} onChange={event=>setEditCity(event.target.value)} maxLength={120}/></label>
        <label>WhatsApp<input value={editWhatsapp} onChange={event=>setEditWhatsapp(event.target.value)} inputMode="tel" maxLength={30}/></label>
        <label>Rate<input value={editRate} onChange={event=>setEditRate(event.target.value)} inputMode="decimal" placeholder="Enter rate"/></label>
        {editError && <p className="ws-profile-muted" role="alert" style={{color:'#B91C1C'}}>{editError}</p>}
        <button className="ws-profile-action primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</button>
      </form>}
      <div className="ws-profile-tabs" role="tablist" aria-label="Page sections">{tabs.map(item=><button key={item} type="button" role="tab" className="ws-profile-tab" aria-selected={tab===item} onClick={()=>setTab(item)}>{item}</button>)}</div>
      <section className="ws-profile-panel" role="tabpanel">
        {tab === 'Posts' && (posts.length ? posts.map(post=><article className="ws-profile-item" key={post.id}><p>{post.content}</p>{post.media_urls?.map(url=><img key={url} className="ws-profile-image" src={url} alt="Page post media"/>)}</article>) : <p className="ws-profile-muted">No published posts yet.</p>)}
        {tab === 'Showcase' && (showcase.length ? showcase.map(item=><article className="ws-profile-item" key={item.id}><strong>{item.title}</strong>{item.description && <p>{item.description}</p>}{item.image_url && <img className="ws-profile-image" src={item.image_url} alt={item.title} />}{item.price !== null && <p>Price: {formatRate(item.price)}</p>}</article>) : <p className="ws-profile-muted">No showcase items yet.</p>)}
        {tab === 'Reviews' && (reviews.length ? reviews.map(review=><article className="ws-profile-item" key={review.id}><strong>{review.rating} / 5</strong>{review.comment && <p>{review.comment}</p>}</article>) : <p className="ws-profile-muted">No reviews yet.</p>)}
        {tab === 'About' && <><h2>About</h2><p className="ws-profile-muted">{page.bio || 'No Page description has been added yet.'}</p><div className="ws-profile-item"><strong>City</strong><p>{page.location || 'Not provided'}</p></div><div className="ws-profile-item"><strong>WhatsApp</strong><p>{page.whatsapp || 'Not provided'}</p></div><div className="ws-profile-item"><strong>Rate</strong><p>{formatRate(page.rate)}</p></div></>}
      </section>
    </>}
    {photoViewer && <div className="ws-photo-viewer" role="dialog" aria-modal="true" aria-label={photoViewer.kind === 'profile' ? 'Profile photo' : 'Cover photo'} onClick={() => setPhotoViewer(null)}>
      <button className="ws-photo-viewer-close" type="button" aria-label="Close full screen photo" onClick={() => setPhotoViewer(null)}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="m18 6-12 12M6 6l12 12"/></svg></button>
      <img src={photoViewer.url} alt={photoViewer.kind === 'profile' ? page?.name ?? 'Profile photo' : (page?.name ?? 'Page') + ' cover'} onClick={event => event.stopPropagation()} />
    </div>}
  </main>;
}
