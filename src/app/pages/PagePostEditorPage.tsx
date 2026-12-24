import { useLanguage } from '../../i18n/LanguageProvider';
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { goBack, useOverlayBack } from '../navigationHistory';
import { supabase } from '../../lib/supabase/client';

type Visibility = 'public' | 'followers' | 'private';
type PageInfo = { id: string; name: string; slug: string | null; owner_id: string; profile_photo_url: string | null };
type ExistingPost = { id: string; content: string; media_urls: string[]; visibility: Visibility };
const MAX_PHOTOS = 10;
const MAX_BYTES = 20 * 1024 * 1024;
const TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const validPhoto = (file: File) => TYPES.has(file.type) && file.size <= MAX_BYTES;
const pagePath = (value: string) => {
  const marker = '/storage/v1/object/sign/page-media/';
  const index = value.indexOf(marker);
  if (index >= 0) return decodeURIComponent(value.slice(index + marker.length).split('?')[0]);
  return /^https?:\/\//i.test(value) ? null : value;
};

export function PagePostEditorPage({ pageKey, viewerId, postId }: { pageKey: string; viewerId: string; postId?: string }) {
  const { t } = useLanguage();
  const [page, setPage] = useState<PageInfo | null>(null);
  const [existing, setExisting] = useState<ExistingPost | null>(null);
  const [existingUrls, setExistingUrls] = useState<string[]>([]);
  const [existingMediaUrls, setExistingMediaUrls] = useState<string[]>([]);
  const [content, setContent] = useState('');
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(0);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const viewportBaselineRef = useRef(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<string[]>([]);
  useEffect(() => { previewRef.current = previews; }, [previews]);
  useEffect(() => {
    const viewport = window.visualViewport;
    const readViewport = () => viewport?.height ?? window.innerHeight;
    viewportBaselineRef.current = Math.max(window.innerHeight, readViewport());
    const isTextEntryFocused = () => {
      const active = document.activeElement;
      return active instanceof HTMLTextAreaElement || (active instanceof HTMLInputElement && !['button', 'checkbox', 'file', 'radio', 'submit'].includes(active.type)) || active instanceof HTMLSelectElement;
    };
    const updateInset = () => {
      const height = readViewport();
      const focused = isTextEntryFocused();
      if (!focused && height >= viewportBaselineRef.current - 80) {
        viewportBaselineRef.current = Math.max(window.innerHeight, height);
      }
      // Compare against the largest keyboard-hidden visual viewport observed in this session.
      // This works when Android resizes either the layout viewport or only the visual viewport.
      const obstruction = focused ? viewportBaselineRef.current - height - (viewport?.offsetTop ?? 0) : 0;
      const next = Math.max(0, Math.round(obstruction));
      setKeyboardInset(current => current === next ? current : next);
    };
    const onFocusChange = () => window.requestAnimationFrame(updateInset);
    updateInset();
    viewport?.addEventListener('resize', updateInset);
    viewport?.addEventListener('scroll', updateInset);
    window.addEventListener('resize', updateInset);
    document.addEventListener('focusin', onFocusChange);
    document.addEventListener('focusout', onFocusChange);
    return () => {
      viewport?.removeEventListener('resize', updateInset);
      viewport?.removeEventListener('scroll', updateInset);
      window.removeEventListener('resize', updateInset);
      document.removeEventListener('focusin', onFocusChange);
      document.removeEventListener('focusout', onFocusChange);
    };
  }, []);
  useEffect(() => () => previewRef.current.forEach(url => URL.revokeObjectURL(url)), []);
  useOverlayBack(confirmDiscard, () => { setConfirmDiscard(false); return false; });

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true); setError('');
      try {
        const pageResult = await supabase.from('pages').select('id,name,slug,owner_id,profile_photo_url').eq('slug', pageKey).maybeSingle<PageInfo>();
        const resolved = pageResult.data ?? (await supabase.from('pages').select('id,name,slug,owner_id,profile_photo_url').eq('id', pageKey).maybeSingle<PageInfo>()).data;
        if (pageResult.error && !resolved) throw pageResult.error;
        if (!resolved) throw new Error('Page not found.');
        const [{ data: member }, postResult] = await Promise.all([
          supabase.from('page_members').select('role').eq('page_id', resolved.id).eq('user_id', viewerId).maybeSingle(),
          postId ? supabase.from('page_posts').select('id,content,media_urls,visibility').eq('id', postId).eq('page_id', resolved.id).maybeSingle<ExistingPost>() : Promise.resolve({ data: null, error: null })
        ]);
        const allowed = resolved.owner_id === viewerId || ['owner', 'admin', 'editor'].includes(member?.role ?? '');
        if (!allowed) throw new Error('You do not have permission to publish on this Page.');
        if (postId && (postResult.error || !postResult.data)) throw postResult.error ?? new Error('Page post not found.');
        if (!active) return;
        setPage(resolved);
        if (postResult.data) {
          setExisting(postResult.data);
          setExistingMediaUrls(postResult.data.media_urls ?? []);
          setContent(postResult.data.content);
          setVisibility(postResult.data.visibility ?? 'public');
          const paths = (postResult.data.media_urls ?? []).map(pagePath).filter((value): value is string => Boolean(value));
          const { data: signed } = paths.length ? await supabase.storage.from('page-media').createSignedUrls(paths, 3600) : { data: [] };
          const signedMap = new Map((signed ?? []).map(item => [item.path, item.signedUrl]));
          setExistingUrls((postResult.data.media_urls ?? []).map(value => { const path = pagePath(value); return path ? signedMap.get(path) ?? value : value; }));
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load the Page post editor.');
      } finally { if (active) setLoading(false); }
    };
    void load();
    return () => { active = false; };
  }, [pageKey, viewerId, postId]);

  const back = () => goBack('/pages/' + encodeURIComponent(page?.slug || pageKey));
  const requestClose = () => {
    if (busy) return;
    if (existing ? content !== existing.content || files.length > 0 || JSON.stringify(existingMediaUrls) !== JSON.stringify(existing.media_urls) : content.trim() || files.length > 0) setConfirmDiscard(true);
    else back();
  };
  const addFiles = (selected: File[]) => {
    const remaining = MAX_PHOTOS - existingMediaUrls.length - files.length;
    const accepted = selected.filter(validPhoto).slice(0, Math.max(0, remaining));
    const issues = [];
    if (selected.some(file => !TYPES.has(file.type))) issues.push('Only JPG, PNG, WebP and GIF are supported.');
    if (selected.some(file => file.size > MAX_BYTES)) issues.push('Each photo must be 20 MiB or smaller.');
    if (selected.filter(validPhoto).length > remaining) issues.push('A Page post can contain up to 10 photos.');
    setError(issues.join(' '));
    setFiles(current => [...current, ...accepted]);
    setPreviews(current => [...current, ...accepted.map(file => URL.createObjectURL(file))]);
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!page || busy) return;
    if (!content.trim() && !files.length && !existingMediaUrls.length) { setError('Add text or at least one photo.'); return; }
    if (files.some(file => !validPhoto(file))) { setError('Each photo must be JPG, PNG, WebP or GIF and 20 MiB or smaller.'); return; }
    setBusy(true); setError('');
    const uploaded: string[] = [];
    try {
      for (let index = 0; index < files.length; index++) {
        const file = files[index];
        setUploadingPhoto(index + 1);
        const ext = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1];
        const path = viewerId + '/pages/' + page.id + '/posts/' + crypto.randomUUID() + '.' + ext;
        const { error: uploadError } = await supabase.storage.from('page-media').upload(path, file, { contentType: file.type, cacheControl: '3600', upsert: false });
        if (uploadError) throw uploadError;
        uploaded.push(path);
      }
      const media_urls = [...existingMediaUrls, ...uploaded];
      const payload = { content: content.trim(), media_urls, visibility };
      const result = existing
        ? await supabase.from('page_posts').update(payload).eq('id', existing.id).eq('page_id', page.id)
        : await supabase.from('page_posts').insert({ ...payload, page_id: page.id, author_id: viewerId });
      if (result.error) throw result.error;
      const removedPaths = (existing?.media_urls ?? []).filter(value => !existingMediaUrls.includes(value)).map(pagePath).filter((value): value is string => Boolean(value));
      if (removedPaths.length) {
        try { await supabase.storage.from('page-media').remove(removedPaths); }
        catch { /* The post is already saved; orphan cleanup can be retried separately. */ }
      }
      back();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : (existing ? 'Could not update the Page post.' : 'Could not create the Page post.'));
      if (uploaded.length) await supabase.storage.from('page-media').remove(uploaded);
    } finally { setBusy(false); setUploadingPhoto(0); }
  };

  return <main className="ws-page-post-editor" role="dialog" aria-modal="true" aria-labelledby="ws-post-editor-title" style={{"--ws-keyboard-inset": `${keyboardInset}px`} as CSSProperties & { '--ws-keyboard-inset': string }}>
    <style>{`
      .ws-page-post-editor{position:fixed;inset:0;z-index:1300;min-height:100dvh;overflow-y:auto;overscroll-behavior:contain;padding:18px 14px calc(112px + env(safe-area-inset-bottom));box-sizing:border-box;background:rgba(24,39,58,.42);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#111827;display:flex;align-items:flex-start;justify-content:center}
      .ws-page-post-editor__shell{width:min(100%,640px);margin:auto; padding-top:2px}
      .ws-page-post-editor__top{display:flex;align-items:center;gap:12px;margin:0 0 18px}
      .ws-page-post-editor__back{width:44px;height:44px;border:1px solid #dbeafe;border-radius:13px;background:rgba(255,255,255,.88);color:#1d4ed8;font-size:22px;cursor:pointer}
      .ws-page-post-editor__heading{min-width:0;flex:1}.ws-page-post-editor__heading h1{margin:0;font-size:22px;letter-spacing:-.04em}.ws-page-post-editor__heading p{margin:4px 0 0;color:#64748b;font-size:13px}
      .ws-page-post-editor__surface{padding:clamp(16px,4vw,24px);border:1px solid rgba(255,255,255,.95);border-radius:26px;background:linear-gradient(145deg,#fff 0%,#f8fbff 58%,#f3fbfa 100%);box-shadow:0 28px 80px rgba(15,35,60,.24),inset 0 1px #fff}
      .ws-page-post-editor__identity{display:flex;align-items:center;gap:11px;padding-bottom:16px;border-bottom:1px solid #eaf0f8}
      .ws-page-post-editor__identity img,.ws-page-post-editor__avatar{width:44px;height:44px;flex:0 0 44px;border-radius:14px;object-fit:cover;background:#eff6ff;display:grid;place-items:center;color:#1d4ed8;font-weight:800}
      .ws-page-post-editor__identity strong{display:block;font-size:14px}.ws-page-post-editor__identity small{color:#64748b;font-size:12px}
      .ws-page-post-editor textarea{width:100%;min-height:180px;margin:16px 0 12px;padding:14px;box-sizing:border-box;resize:vertical;border:1px solid #dbe5f2;border-radius:13px;background:#fbfdff;color:#111827;font:inherit;font-size:15px;line-height:1.6;font-weight:500;outline:none}
      .ws-page-post-editor textarea:focus{border-color:#60a5fa;box-shadow:0 0 0 3px rgba(37,99,235,.1)}
      .ws-page-post-editor__controls{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:12px 0}
      .ws-page-post-editor select{min-height:42px;padding:0 34px 0 12px;border:1px solid #dbe5f2;border-radius:10px;background:#fff;color:#1f2937;font-weight:700}
      .ws-page-post-editor__add{min-height:44px;padding:0 14px;border:1px solid #bfdbfe;border-radius:11px;background:#eff6ff;color:#1d4ed8;font-weight:800;cursor:pointer}
      .ws-page-post-editor__grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:9px;margin:14px 0}
      .ws-page-post-editor__photo{position:relative;aspect-ratio:1;border-radius:12px;overflow:hidden;background:#f1f5f9}.ws-page-post-editor__photo img{width:100%;height:100%;object-fit:cover}
      .ws-page-post-editor__remove{position:absolute;top:5px;right:5px;width:30px;height:30px;border:0;border-radius:50%;background:#fff;color:#b91c1c;font-size:20px;cursor:pointer}
      .ws-page-post-editor__footer{display:flex;justify-content:flex-end;gap:9px;flex-wrap:wrap;margin-top:20px}.ws-page-post-editor__action-dock{position:fixed;left:50%;bottom:var(--ws-keyboard-inset,0px);z-index:1400;transform:translateX(-50%);width:min(calc(100% - 20px),640px);box-sizing:border-box;display:flex;justify-content:flex-end;gap:9px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));border:1px solid #dbeafe;border-bottom:0;border-radius:16px 16px 0 0;background:rgba(255,255,255,.97);box-shadow:0 -8px 28px rgba(15,23,42,.12);backdrop-filter:blur(14px)}.ws-page-post-editor__action-dock button{min-height:46px;padding:0 18px;border-radius:11px;font-weight:800;cursor:pointer}.ws-page-post-editor__action-dock .ws-page-post-editor__cancel{border:1px solid #dbe5f2;background:#fff;color:#475569}.ws-page-post-editor__action-dock .ws-page-post-editor__publish{border:1px solid #2866c8;background:linear-gradient(135deg,#4389e8,#245fbd);color:#fff;box-shadow:0 7px 16px rgba(42,105,195,.2)}
      .ws-page-post-editor__footer button{min-height:46px;padding:0 18px;border-radius:11px;font-weight:800;cursor:pointer}
      .ws-page-post-editor__cancel{border:1px solid #dbe5f2;background:#fff;color:#475569}.ws-page-post-editor__publish{border:1px solid #2563eb;background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#fff;box-shadow:0 5px 14px rgba(37,99,235,.2)}
      .ws-page-post-editor__error{padding:11px 13px;border:1px solid #fecaca;border-radius:10px;background:#fff7f7;color:#b91c1c;font-size:13px}
      .ws-page-post-editor__dialog{position:fixed;inset:0;z-index:1500;display:grid;place-items:center;padding:20px;background:rgba(15,23,42,.38)}
      .ws-page-post-editor__dialog section{width:min(100%,360px);padding:20px;border:1px solid #dbeafe;border-radius:18px;background:#fff;box-shadow:0 20px 60px rgba(15,23,42,.2)}
      .ws-page-post-editor__dialog h2{margin:0 0 8px;font-size:18px}.ws-page-post-editor__dialog p{color:#64748b;font-size:14px;line-height:1.5}
      @media(max-width:420px){.ws-page-post-editor{padding:12px 10px 24px}.ws-page-post-editor__surface{padding:14px}.ws-page-post-editor__heading h1{font-size:20px}}
    `}</style>
    <div className="ws-page-post-editor__shell">
      <header className="ws-page-post-editor__top"><button type="button" className="ws-page-post-editor__back" onClick={requestClose} aria-label="Back to Page">‹</button><div className="ws-page-post-editor__heading"><h1 id="ws-post-editor-title">{existing ? 'Edit Post' : 'Create a Post'}</h1><p>{existing ? 'Update your Page post' : 'Share an update with your followers'}</p></div></header>
      {loading ? <div className="ws-page-post-editor__surface" role="status">{t('loadingPageEditor')}</div> : error && !page ? <div className="ws-page-post-editor__error" role="alert">{error}</div> : page && <form className="ws-page-post-editor__surface" onSubmit={submit}>
        <div className="ws-page-post-editor__identity">{page.profile_photo_url ? <img src={page.profile_photo_url} alt="" /> : <span className="ws-page-post-editor__avatar">{page.name.slice(0,1).toUpperCase()}</span>}<span><strong>{page.name}</strong><small>{existing ? 'Editing as Page' : 'Posting as Page'}</small></span></div>
        <textarea aria-label="Post text" placeholder="Share an update about your work or business…" value={content} onChange={event=>setContent(event.target.value)} maxLength={3000} autoFocus />
        <div className="ws-page-post-editor__controls"><label>Who can see this? <select value={visibility} onChange={event=>setVisibility(event.target.value as Visibility)}><option value="public">{t('public')}</option><option value="followers">{t('onlyFollowers')}</option><option value="private">{t('onlyMe')}</option></select></label><button type="button" className="ws-page-post-editor__add" disabled={busy || existingMediaUrls.length + files.length >= MAX_PHOTOS} onClick={()=>inputRef.current?.click()}>{t('addPhotos')}</button></div>
        <input ref={inputRef} hidden type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" onChange={event=>{addFiles(Array.from(event.target.files ?? []));event.target.value='';}} />
        <div className="ws-page-post-editor__grid">{existingUrls.map((url,index)=><div className="ws-page-post-editor__photo" key={'old-'+index}><img src={url} alt={'Existing post photo '+(index+1)} /><button type="button" className="ws-page-post-editor__remove" aria-label={'Remove existing photo '+(index+1)} disabled={busy} onClick={()=>{setExistingUrls(current=>current.filter((_,i)=>i!==index));setExistingMediaUrls(current=>current.filter((_,i)=>i!==index));}}>×</button></div>)}{previews.map((url,index)=><div className="ws-page-post-editor__photo" key={url}><img src={url} alt={'Selected photo '+(index+1)} /><button type="button" className="ws-page-post-editor__remove" aria-label={'Remove photo '+(index+1)} disabled={busy} onClick={()=>{URL.revokeObjectURL(url);setFiles(current=>current.filter((_,i)=>i!==index));setPreviews(current=>current.filter((_,i)=>i!==index));}}>×</button></div>)}</div>
        <p style={{margin:'6px 0',color:'#64748b',fontSize:12}}>{existingMediaUrls.length+files.length}/{MAX_PHOTOS} photos · Up to 20 MiB each · Original quality</p>
        {busy && files.length > 0 && <p role="status" aria-live="polite" style={{padding:'10px 12px',borderRadius:10,background:'#eff6ff',color:'#1d4ed8',fontSize:13,fontWeight:700}}>Uploading photo {uploadingPhoto} of {files.length} in original quality. Keep this screen open.</p>}
        {error && <p className="ws-page-post-editor__error" role="alert">{error}</p>}
      </form>}
    </div>
    {page && !loading && <div className="ws-page-post-editor__action-dock"><button type="button" className="ws-page-post-editor__cancel" disabled={busy} onClick={requestClose}>Cancel</button><button type="button" className="ws-page-post-editor__publish" disabled={busy} onClick={()=>{document.querySelector<HTMLFormElement>(".ws-page-post-editor form")?.requestSubmit();}}>{busy ? 'Saving…' : existing ? 'Save Changes' : 'Publish Post'}</button></div>}
    {confirmDiscard && <div className="ws-page-post-editor__dialog" role="presentation"><section role="alertdialog" aria-modal="true" aria-labelledby="ws-page-post-discard-title"><h2 id="ws-page-post-discard-title">{t('discardPostQuestion')}</h2><p>{t('unsavedPostWarning')}</p><div className="ws-page-post-editor__footer"><button type="button" className="ws-page-post-editor__cancel" onClick={()=>setConfirmDiscard(false)}>{t('keepEditing')}</button><button type="button" className="ws-page-post-editor__publish" onClick={back}>{t('discard')}</button></div></section></div>}
  </main>;
}
