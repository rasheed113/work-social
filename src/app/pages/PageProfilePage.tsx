import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ChangeEvent, FormEvent } from 'react';
import { goBack, navigate } from '../navigationHistory';
import { supabase } from '../../lib/supabase/client';

type PageRecord = {
  id: string; owner_id: string; name: string; slug: string | null; category: string;
  bio: string | null; profile_photo_url: string | null; cover_photo_url: string | null;
  location: string | null; whatsapp: string | null; rate: number | null;
  settings: { reviews_enabled?: boolean; comments_enabled?: boolean; who_can_publish?: string } | null;
};
type Tab = 'Posts' | 'Showcase' | 'Reviews' | 'About';
type ContentVisibility = 'public' | 'followers' | 'private';
const PAGE_IMAGE_MAX_COUNT = 10;
const PAGE_IMAGE_MAX_BYTES = 20 * 1024 * 1024;
const PAGE_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const isPageImage = (file: File) => PAGE_IMAGE_MIME_TYPES.has(file.type) && file.size <= PAGE_IMAGE_MAX_BYTES;
const pageMediaPathFromUrl = (value: string) => {
  const marker = '/storage/v1/object/sign/page-media/';
  const index = value.indexOf(marker);
  if (index >= 0) return decodeURIComponent(value.slice(index + marker.length).split('?')[0]);
  return /^https?:\/\//i.test(value) ? null : value;
};
async function signPageMediaUrls(values: string[]) {
  const paths = [...new Set(values.map(pageMediaPathFromUrl).filter((path): path is string => Boolean(path)))];
  if (!paths.length) return values;
  const { data, error } = await supabase.storage.from('page-media').createSignedUrls(paths, 3600);
  if (error) throw error;
  const failed = (data ?? []).find(item => item.error);
  if (failed) throw new Error(String(failed.error || 'Could not load Page photos.'));
  const signed = new Map((data ?? []).filter(item => item.signedUrl).map(item => [item.path, item.signedUrl as string]));
  return values.map(value => {
    const path = pageMediaPathFromUrl(value);
    return path ? signed.get(path) ?? value : value;
  });
}
async function removePageMedia(values: string[]) {
  const paths = [...new Set(values.map(pageMediaPathFromUrl).filter((path): path is string => Boolean(path)))];
  if (!paths.length) return;
  const { error } = await supabase.storage.from('page-media').remove(paths);
  if (error) throw error;
}
function PageUploadProgress({ files, previews, current, label }: { files: File[]; previews: string[]; current: number; label: string }) {
  if (!files.length || current < 1) return null;
  const total = files.length;
  const completed = Math.max(0, current - 1);
  const percent = Math.round((completed / total) * 100);
  const activeFile = files[Math.min(current - 1, total - 1)];
  const activePreview = previews[Math.min(current - 1, previews.length - 1)];
  return <section className="ws-page-upload-progress" role="status" aria-live="polite" aria-label={label}>
    <div className="ws-page-upload-progress-top">
      <span className="ws-page-upload-progress-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V4m-4 4 4-4 4 4"/><path d="M5 14v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5"/></svg></span>
      <div className="ws-page-upload-progress-copy"><strong>{label}</strong><span>Preparing your photos in original quality</span></div>
      <b>{current}/{total}</b>
    </div>
    <div className="ws-page-upload-progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label="Photo upload progress"><span style={{width: percent + '%'}} /></div>
    <div className="ws-page-upload-progress-current">
      {activePreview ? <img src={activePreview} alt="" /> : <span className="ws-page-upload-progress-placeholder" aria-hidden="true">▧</span>}
      <div><strong>Uploading photo {current} of {total}</strong><span>{activeFile?.name || 'Selected photo'} · {activeFile ? (activeFile.size / (1024 * 1024)).toFixed(1) + ' MB' : ''}</span></div>
      <span className="ws-page-upload-spinner" aria-hidden="true" />
    </div>
    <p>Keep this screen open while your photos upload.</p>
  </section>;
}

const visibilityOptions: Array<{value: ContentVisibility; label: string}> = [
  { value: 'public', label: 'Public' },
  { value: 'followers', label: 'Only Followers' },
  { value: 'private', label: 'Only Me' },
];

const tabs: Tab[] = ['Posts', 'Showcase', 'Reviews', 'About'];

function formatRate(rate: number | null) {
  if (rate === null || !Number.isFinite(Number(rate))) return 'Not provided';
  return new Intl.NumberFormat('en-PK', { maximumFractionDigits: 2 }).format(Number(rate));
}

function VisibilityDropdown({ value, onChange, disabledValues = [], disabled = false, ariaLabel = 'Content privacy' }: { value: ContentVisibility; onChange: (value: ContentVisibility) => void; disabledValues?: ContentVisibility[]; disabled?: boolean; ariaLabel?: string }) {
  const [open, setOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{top:number;left:number;maxHeight:number}>({top:0,left:0,maxHeight:220});
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const placeMenu = () => {
      const trigger = rootRef.current?.querySelector('button');
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
      const viewportWidth = window.visualViewport?.width ?? window.innerWidth;
      const menuHeight = Math.min(220, Math.max(120, visibilityOptions.length * 52 + 10));
      const spaceBelow = viewportHeight - rect.bottom - 10;
      const spaceAbove = rect.top - 10;
      const top = spaceBelow >= menuHeight
        ? rect.bottom + 6
        : spaceAbove >= menuHeight
          ? rect.top - menuHeight - 6
          : Math.max(10, viewportHeight - menuHeight - 10);
      const left = Math.max(10, Math.min(rect.left, viewportWidth - Math.max(170, rect.width) - 10));
      setMenuPosition({top, left, maxHeight: Math.max(96, Math.min(220, viewportHeight - 20))});
    };
    const closeOnOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    placeMenu();
    document.addEventListener('pointerdown', closeOnOutside);
    document.addEventListener('keydown', closeOnEscape);
    window.addEventListener('resize', placeMenu);
    window.addEventListener('scroll', placeMenu, true);
    window.visualViewport?.addEventListener('resize', placeMenu);
    window.visualViewport?.addEventListener('scroll', placeMenu);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEscape);
      window.removeEventListener('resize', placeMenu);
      window.removeEventListener('scroll', placeMenu, true);
      window.visualViewport?.removeEventListener('resize', placeMenu);
      window.visualViewport?.removeEventListener('scroll', placeMenu);
    };
  }, [open]);

  const selected = visibilityOptions.find(option => option.value === value) ?? visibilityOptions[0];
  return <div className="ws-visibility-dropdown" ref={rootRef}>
    <button type="button" className="ws-visibility-dropdown-trigger" aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open} disabled={disabled} onClick={() => setOpen(current => !current)}>
      <span>{selected.label}</span><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="m3.5 6 4.5 4 4.5-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </button>
    {open && createPortal(<div ref={menuRef} className="ws-visibility-dropdown-menu" role="listbox" aria-label={ariaLabel} style={{position:'fixed',top:menuPosition.top,left:menuPosition.left,maxHeight:menuPosition.maxHeight,overflowY:'auto',overscrollBehavior:'contain'}}>
      {visibilityOptions.map(option => {
        const optionDisabled = disabledValues.includes(option.value);
        return <button key={option.value} type="button" role="option" aria-selected={value === option.value} aria-disabled={optionDisabled} disabled={optionDisabled} className={`ws-visibility-dropdown-option${value === option.value ? ' selected' : ''}`} onClick={() => { onChange(option.value); setOpen(false); }}>
          <span>{option.label}</span>{value === option.value && <span aria-hidden="true">✓</span>}
          {optionDisabled && <small>Database update required</small>}
        </button>;
      })}
    </div>, document.body)}
  </div>;
}

export function PageProfilePage({ pageKey, viewerId }: { pageKey: string; viewerId: string }) {
  const [page, setPage] = useState<PageRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [tab, setTab] = useState<Tab>('Posts');
  const [followers, setFollowers] = useState(0);
  const [followersOpen, setFollowersOpen] = useState(false);
  const [followerRows, setFollowerRows] = useState<Array<{id:string;username:string|null;display_name:string|null;avatar_url:string|null}>>([]);
  const [followersLoading, setFollowersLoading] = useState(false);
  const [followersError, setFollowersError] = useState('');
  const [followersHasMore, setFollowersHasMore] = useState(false);
  const [followersOffset, setFollowersOffset] = useState(0);
  const [following, setFollowing] = useState(false);
  const [shareMessage, setShareMessage] = useState('');
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [posts, setPosts] = useState<Array<{id:string;content:string;media_urls:string[];created_at:string;status:string;visibility:ContentVisibility}>>([]);
  const [visibilitySchemaAvailable, setVisibilitySchemaAvailable] = useState(false);
  const [postVisibility, setPostVisibility] = useState<ContentVisibility>('public');
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editingPostText, setEditingPostText] = useState('');
  const [contentEditBusy, setContentEditBusy] = useState(false);
  const [pendingRemoval, setPendingRemoval] = useState<{ kind: 'post' | 'showcase'; id: string } | null>(null);
  const [removalBusy, setRemovalBusy] = useState(false);
  const [memberRole, setMemberRole] = useState<'owner'|'admin'|'editor'|null>(null);
  const [postText, setPostText] = useState('');
  const [postFiles, setPostFiles] = useState<File[]>([]);
  const [showPostComposer, setShowPostComposer] = useState(false);
  const [postPhotoPreviews, setPostPhotoPreviews] = useState<string[]>([]);
  const postPhotoInput = useRef<HTMLInputElement>(null);
  const postPreviewUrlsRef = useRef<string[]>([]);
  const [postBusy, setPostBusy] = useState(false);
  const [postMessage, setPostMessage] = useState('');
  useEffect(() => { postPreviewUrlsRef.current = postPhotoPreviews; }, [postPhotoPreviews]);
  useEffect(() => () => postPreviewUrlsRef.current.forEach(url => URL.revokeObjectURL(url)), []);
  const [showcaseTitle, setShowcaseTitle] = useState('');
  const [showcaseDescription, setShowcaseDescription] = useState('');
  const [showcasePrice, setShowcasePrice] = useState('');
  const [showcaseFiles, setShowcaseFiles] = useState<File[]>([]);
  const [showcasePhotoPreviews, setShowcasePhotoPreviews] = useState<string[]>([]);
  const showcasePreviewUrlsRef = useRef<string[]>([]);
  const [showcaseUploadProgress, setShowcaseUploadProgress] = useState(0);
  const [showcaseMediaSchemaAvailable, setShowcaseMediaSchemaAvailable] = useState(false);
  useEffect(() => { showcasePreviewUrlsRef.current = showcasePhotoPreviews; }, [showcasePhotoPreviews]);
  useEffect(() => () => showcasePreviewUrlsRef.current.forEach(url => URL.revokeObjectURL(url)), []);
  const [showcaseFormOpen, setShowcaseFormOpen] = useState(false);
  const showcasePhotoInput = useRef<HTMLInputElement>(null);
  const [showcaseBusy, setShowcaseBusy] = useState(false);
  const [showcaseMessage, setShowcaseMessage] = useState('');

  const [reviewRating, setReviewRating] = useState('5');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewMessage, setReviewMessage] = useState('');
  const [showcase, setShowcase] = useState<Array<{id:string;title:string;description:string|null;image_url:string|null;image_urls:string[];display_image_urls:string[];price:number|null;visibility:ContentVisibility;created_by:string}>>([]);
  const [showcaseVisibility, setShowcaseVisibility] = useState<ContentVisibility>('public');
  const [editingShowcaseId, setEditingShowcaseId] = useState<string | null>(null);
  const [editingShowcaseTitle, setEditingShowcaseTitle] = useState('');
  const [editingShowcaseDescription, setEditingShowcaseDescription] = useState('');
  const [editingShowcasePrice, setEditingShowcasePrice] = useState('');
  const [editingShowcaseImagePaths, setEditingShowcaseImagePaths] = useState<string[]>([]);
  const [editingShowcaseImageUrls, setEditingShowcaseImageUrls] = useState<string[]>([]);
  const [editingShowcaseFiles, setEditingShowcaseFiles] = useState<File[]>([]);
  const [editingShowcaseFilePreviews, setEditingShowcaseFilePreviews] = useState<string[]>([]);
  const editingShowcasePreviewUrlsRef = useRef<string[]>([]);
  const editingShowcasePhotoInput = useRef<HTMLInputElement>(null);
  const [postUploadProgress, setPostUploadProgress] = useState(0);
  useEffect(() => { editingShowcasePreviewUrlsRef.current = editingShowcaseFilePreviews; }, [editingShowcaseFilePreviews]);
  useEffect(() => () => editingShowcasePreviewUrlsRef.current.forEach(url => URL.revokeObjectURL(url)), []);
  const [reviews, setReviews] = useState<Array<{id:string;rating:number;comment:string|null;created_at:string}>>([]);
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
      let [followerResult, followResult, postResult, showcaseResult, reviewResult, memberResult] = await Promise.all([
        supabase.from('page_followers').select('id', { count: 'exact', head: true }).eq('page_id', loaded.id),
        supabase.from('page_followers').select('id').eq('page_id', loaded.id).eq('user_id', viewerId).maybeSingle(),
        supabase.from('page_posts').select('id,content,media_urls,created_at,status,visibility').eq('page_id', loaded.id).in('status', ['published', 'approved', 'pending']).order('created_at', { ascending: false }),
        
        supabase.from('page_showcase').select('id,title,description,image_url,image_urls,price,visibility,created_by').eq('page_id', loaded.id).order('created_at', { ascending: false }),
        supabase.from('page_reviews').select('id,rating,comment,created_at').eq('page_id', loaded.id).order('created_at', { ascending: false }),
        supabase.from('page_members').select('role').eq('page_id', loaded.id).eq('user_id', viewerId).maybeSingle(),
      ]);
      const missingShowcaseMediaSchema = Boolean(showcaseResult.error && /image_urls.*?(does not exist|schema cache)|column .*?image_urls/i.test(showcaseResult.error.message));
      const missingVisibilitySchema = [postResult.error, showcaseResult.error].some(error =>
        Boolean(error && /column .*?(visibility|created_by).*?does not exist|could not find.*?(visibility|created_by).*?(column|schema cache)|(visibility|created_by).*?schema cache/i.test(error.message))
      );
      let postRows = (postResult.data ?? []) as Array<typeof posts[number]>;
      let showcaseRows = (showcaseResult.data ?? []) as Array<typeof showcase[number]>;
      let contentLoadFailed = Boolean(postResult.error || showcaseResult.error);
      if (missingVisibilitySchema || missingShowcaseMediaSchema) {
        // Preserve existing content while either additive Pages migration is pending.
        const legacyShowcaseColumns = ['id', 'title', 'description', 'image_url', ...(missingShowcaseMediaSchema || missingVisibilitySchema ? [] : ['image_urls']), 'price', ...(missingVisibilitySchema ? [] : ['visibility', 'created_by'])].join(',');
        const [legacyPosts, legacyShowcase] = await Promise.all([
          missingVisibilitySchema
            ? supabase.from('page_posts').select('id,content,media_urls,created_at,status').eq('page_id', loaded.id).in('status', ['published', 'approved', 'pending']).order('created_at', { ascending: false })
            : Promise.resolve({ data: postResult.data, error: null }),
          supabase.from('page_showcase').select(legacyShowcaseColumns).eq('page_id', loaded.id).order('created_at', { ascending: false }),
        ]);
        postRows = (legacyPosts.data ?? []) as Array<typeof posts[number]>;
        showcaseRows = (legacyShowcase.data ?? []) as unknown as Array<typeof showcase[number]>;
        contentLoadFailed = Boolean(legacyPosts.error || legacyShowcase.error);
        setVisibilitySchemaAvailable(!missingVisibilitySchema && !postResult.error);
        setShowcaseMediaSchemaAvailable(!missingShowcaseMediaSchema && !missingVisibilitySchema && !legacyShowcase.error);
      } else {
        setVisibilitySchemaAvailable(!postResult.error && !showcaseResult.error);
        setShowcaseMediaSchemaAvailable(true);
      }
      if (contentLoadFailed) setLoadError('Could not load Page content. Please refresh and try again.');
      setFollowers(followerResult.count ?? 0);
      setFollowing(Boolean(followResult.data));
      const postMedia = await Promise.all(postRows.map(async post => ({ ...post, media_urls: await signPageMediaUrls(post.media_urls ?? []), visibility: post.visibility ?? 'public' })));
      const showcaseMedia = await Promise.all(showcaseRows.map(async item => {
        const imagePaths = Array.isArray(item.image_urls) ? item.image_urls : [];
        const displayUrls = await signPageMediaUrls(imagePaths.length ? imagePaths : (item.image_url ? [item.image_url] : []));
        return { ...item, image_urls: imagePaths, display_image_urls: displayUrls, visibility: item.visibility ?? 'public', created_by: item.created_by ?? '' };
      }));
      setPosts(postMedia);
      setShowcase(showcaseMedia);
      setReviews((reviewResult.data ?? []) as typeof reviews);
      setMemberRole((memberResult.data?.role as 'owner'|'admin'|'editor'|undefined) ?? null);
    } catch {
      setPage(null);
      setLoadError('Page not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadPage(); }, [pageKey, viewerId]);

  const isOwner = page?.owner_id === viewerId;
  const canManageContent = isOwner || memberRole === 'owner' || memberRole === 'admin' || memberRole === 'editor';
  const canCreatePost = isOwner || memberRole === 'owner' || memberRole === 'admin' || memberRole === 'editor';
  const pageShareUrl = () => page ? window.location.origin + '/pages/' + encodeURIComponent(page.slug || page.id) : '';
  const copyPageLink = async () => {
    const url = pageShareUrl();
    if (!url) return;
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(url);
      else {
        const input = document.createElement('textarea'); input.value = url; input.setAttribute('readonly','');
        input.style.position='fixed'; input.style.opacity='0'; document.body.appendChild(input); input.select();
        const copied=document.execCommand('copy'); input.remove(); if(!copied) throw new Error('Clipboard unavailable');
      }
      setShareMessage('Page link copied.'); setShareMenuOpen(false);
    } catch { setShareMessage('Could not copy the Page link. Please try again.'); }
  };
  const sharePageToHome = () => {
    const url=pageShareUrl(); if(!url) return;
    setShareMenuOpen(false);
    navigate('/?sharePage='+encodeURIComponent(url));
  };
  const sharePageToInbox = () => {
    const url=pageShareUrl(); if(!url) return;
    setShareMenuOpen(false);
    navigate('/inbox?sharePage='+encodeURIComponent(url));
  };
  const sharePageOnWhatsApp = () => {
    const url=pageShareUrl(); if(!url) return;
    setShareMenuOpen(false);
    window.open('https://wa.me/?text='+encodeURIComponent('View '+page?.name+' on Work Social: '+url),'_blank','noopener,noreferrer');
  };
  const sharePageMore = async () => {
    const url=pageShareUrl(); if(!url) return;
    setShareMenuOpen(false);
    try {
      if(navigator.share) await navigator.share({title:page?.name??'Work Social Page',text:'View this Page on Work Social',url});
      else setShareMessage('Your device does not provide a native share sheet. Use Copy Link instead.');
    } catch(error) { if(error instanceof Error && error.name!=='AbortError') setShareMessage('Could not open the device share sheet.'); }
  };

  const loadFollowers = async (reset = false) => {
    if (!page || followersLoading) return;
    const offset = reset ? 0 : followersOffset;
    setFollowersLoading(true);
    setFollowersError('');
    try {
      const pageSize = 20;
      const { data: followRows, error: followError } = await supabase
        .from('page_followers')
        .select('user_id,created_at')
        .eq('page_id', page.id)
        .order('created_at', { ascending: false })
        .range(offset, offset + pageSize - 1);
      if (followError) throw followError;
      const ids = (followRows ?? []).map(row => row.user_id);
      const { data: profileRows, error: profileError } = ids.length
        ? await supabase.from('profiles').select('id,username,display_name,avatar_url').in('id', ids)
        : { data: [], error: null };
      if (profileError) throw profileError;
      const profileById = new Map((profileRows ?? []).map(profile => [profile.id, profile]));
      const nextRows = ids.map(id => {
        const profile = profileById.get(id);
        return {
          id,
          username: profile?.username ?? null,
          display_name: profile?.display_name ?? null,
          avatar_url: profile?.avatar_url ?? null,
        };
      });
      setFollowerRows(current => reset ? nextRows : [...current, ...nextRows]);
      setFollowersOffset(offset + ids.length);
      setFollowersHasMore(ids.length === pageSize);
    } catch {
      setFollowersError('Could not load followers. Please try again.');
    } finally {
      setFollowersLoading(false);
    }
  };

  const openFollowers = () => {
    setFollowersOpen(true);
    setFollowerRows([]);
    setFollowersOffset(0);
    setFollowersHasMore(false);
    void loadFollowers(true);
  };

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
    }  };

  const uploadPageMedia = async (file: File, folder: 'posts'|'showcase') => {
    if (!page) throw new Error('Page is unavailable.');
    if (!isPageImage(file)) throw new Error('Choose a JPG, PNG, WebP or GIF image up to 20 MB.');
    const extension = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1];
    const path = viewerId + '/pages/' + page.id + '/' + folder + '/' + crypto.randomUUID() + '.' + extension;
    const { error } = await supabase.storage.from('page-media').upload(path, file, { contentType: file.type, cacheControl: '3600', upsert: false });
    if (error) throw error;
    return path;
  };

  const createPost = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!page || !canCreatePost || postBusy) return;
    if (!postText.trim() && postFiles.length === 0) { setPostMessage('Add text or at least one photo.'); return; }
    if (postFiles.length > PAGE_IMAGE_MAX_COUNT) { setPostMessage('You can add up to 10 photos.'); return; }
    if (postFiles.some(file => !isPageImage(file))) { setPostMessage('Each photo must be JPG, PNG, WebP or GIF and 20 MB or smaller.'); return; }
    setPostBusy(true); setPostMessage(''); setPostUploadProgress(0);
    const uploaded: string[] = [];
    try {
      for (let index = 0; index < postFiles.length; index++) {
        setPostUploadProgress(index + 1);
        uploaded.push(await uploadPageMedia(postFiles[index], 'posts'));
      }
      const postPayload = { page_id: page.id, author_id: viewerId, content: postText.trim(), media_urls: uploaded, ...(visibilitySchemaAvailable ? { visibility: postVisibility } : {}) };
      const { error } = await supabase.from('page_posts').insert(postPayload);
      if (error) throw error;
      setPostText(''); setPostVisibility('public'); setPostFiles([]); postPhotoPreviews.forEach(url => URL.revokeObjectURL(url)); setPostPhotoPreviews([]); setShowPostComposer(false); setPostUploadProgress(0);
      setPostMessage('Post published.');
      await loadPage();
    } catch (error) {
      setPostMessage(error instanceof Error ? error.message : 'Could not create the Page post.');
      if (uploaded.length) {
        const { error: cleanupError } = await supabase.storage.from('page-media').remove(uploaded);
        if (cleanupError) setPostMessage((error instanceof Error ? error.message : 'Could not create the Page post.') + ' Some temporary uploads could not be cleaned up.');
      }
    } finally { setPostBusy(false); setPostUploadProgress(0); }
  };

  const createShowcase = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!page || !canManageContent || showcaseBusy) return;
    const price = showcasePrice.trim() ? Number(showcasePrice) : null;
    if (price !== null && (!Number.isFinite(price) || price < 0)) { setShowcaseMessage('Enter a valid price.'); return; }
    if (!showcaseMediaSchemaAvailable) { setShowcaseMessage('The Page multi-photo database update is required before adding Showcase photos.'); return; }
    if (showcaseFiles.length > PAGE_IMAGE_MAX_COUNT || showcaseFiles.some(file => !isPageImage(file))) { setShowcaseMessage('Choose up to 10 JPG, PNG, WebP or GIF photos, 20 MB each.'); return; }
    setShowcaseBusy(true); setShowcaseMessage(''); setShowcaseUploadProgress(0);
    const uploaded: string[] = [];
    try {
      for (let index = 0; index < showcaseFiles.length; index++) {
        setShowcaseUploadProgress(index + 1);
        uploaded.push(await uploadPageMedia(showcaseFiles[index], 'showcase'));
      }
      const showcasePayload = { page_id: page.id, title: showcaseTitle.trim(), description: showcaseDescription.trim() || null, image_url: null, image_urls: uploaded, price, ...(visibilitySchemaAvailable ? { visibility: showcaseVisibility, created_by: viewerId } : {}) };
      const { error } = await supabase.from('page_showcase').insert(showcasePayload);
      if (error) throw error;
      setShowcaseTitle(''); setShowcaseDescription(''); setShowcasePrice(''); setShowcaseVisibility('public'); setShowcaseFiles([]); showcasePhotoPreviews.forEach(url => URL.revokeObjectURL(url)); setShowcasePhotoPreviews([]); setShowcaseUploadProgress(0);
      if (showcasePhotoInput.current) showcasePhotoInput.current.value = '';
      setShowcaseFormOpen(false);
      setShowcaseMessage('Showcase item added.'); await loadPage();
    } catch (error) {
      setShowcaseMessage(error instanceof Error ? error.message : 'Could not add showcase item.');
      if (uploaded.length) {
        const { error: cleanupError } = await supabase.storage.from('page-media').remove(uploaded);
        if (cleanupError) setShowcaseMessage((error instanceof Error ? error.message : 'Could not add showcase item.') + ' Some temporary uploads could not be cleaned up.');
      }
    } finally { setShowcaseBusy(false); setShowcaseUploadProgress(0); }
  };

  const deleteShowcaseItem = async (itemId: string) => {
    if (!page || !canManageContent) return;
    setPendingRemoval({ kind: 'showcase', id: itemId });
  };

  const startPostEdit = (post: typeof posts[number]) => {
    if (!page) return;
    navigate('/pages/' + encodeURIComponent(page.slug || page.id) + '/posts/' + encodeURIComponent(post.id) + '/edit');
  };
  const savePostEdit = async (postId: string) => {
    if (!page || contentEditBusy) return;
    setContentEditBusy(true);
    const postUpdate = { content: editingPostText.trim() };
    const { error } = await supabase.from('page_posts').update(postUpdate).eq('id', postId).eq('page_id', page.id);
    if (error) setPostMessage('Could not update this post. Please try again.');
    else { setEditingPostId(null); setPostMessage('Post updated.'); await loadPage(); }
    setContentEditBusy(false);
  };
  const deletePagePost = async (postId: string) => {
    if (!page || !canManageContent) return;
    setPendingRemoval({ kind: 'post', id: postId });
  };
  const updatePostPrivacy = async (postId: string, visibility: ContentVisibility) => {
    if (!page || !canManageContent || !visibilitySchemaAvailable || contentEditBusy) return;
    setContentEditBusy(true);
    const { error } = await supabase.from('page_posts').update({ visibility }).eq('id', postId).eq('page_id', page.id);
    if (error) setPostMessage('Could not update post privacy. Please try again.');
    else { setPosts(current => current.map(post => post.id === postId ? { ...post, visibility } : post)); setPostMessage('Post privacy updated.'); }
    setContentEditBusy(false);
  };
  const updateShowcasePrivacy = async (itemId: string, visibility: ContentVisibility) => {
    if (!page || !canManageContent || !visibilitySchemaAvailable || contentEditBusy) return;
    setContentEditBusy(true);
    const { error } = await supabase.from('page_showcase').update({ visibility }).eq('id', itemId).eq('page_id', page.id);
    if (error) setShowcaseMessage('Could not update Showcase privacy. Please try again.');
    else { setShowcase(current => current.map(item => item.id === itemId ? { ...item, visibility } : item)); setShowcaseMessage('Showcase privacy updated.'); }
    setContentEditBusy(false);
  };
  const startShowcaseEdit = (item: typeof showcase[number]) => {
    setEditingShowcaseId(item.id); setEditingShowcaseTitle(item.title); setEditingShowcaseDescription(item.description ?? '');
    setEditingShowcasePrice(item.price === null ? '' : String(item.price));
    setEditingShowcaseImagePaths(item.image_urls ?? []);
    setEditingShowcaseImageUrls(item.display_image_urls ?? []);
    setEditingShowcaseFiles([]);
    editingShowcaseFilePreviews.forEach(url => URL.revokeObjectURL(url));
    setEditingShowcaseFilePreviews([]);
  };
  const saveShowcaseEdit = async (itemId: string) => {
    if (!page || contentEditBusy) return;
    const price = editingShowcasePrice.trim() ? Number(editingShowcasePrice) : null;
    if (price !== null && (!Number.isFinite(price) || price < 0)) { setShowcaseMessage('Enter a valid price.'); return; }
    if (!editingShowcaseTitle.trim()) { setShowcaseMessage('Enter a title.'); return; }
    if (!showcaseMediaSchemaAvailable) { setShowcaseMessage('The Page multi-photo database update is required before editing Showcase photos.'); return; }
    if (editingShowcaseImagePaths.length + editingShowcaseFiles.length > PAGE_IMAGE_MAX_COUNT || editingShowcaseFiles.some(file => !isPageImage(file))) { setShowcaseMessage('A Showcase item can contain up to 10 photos, 20 MB each.'); return; }
    setContentEditBusy(true); setShowcaseUploadProgress(0);
    const uploaded: string[] = [];
    try {
      for (let index = 0; index < editingShowcaseFiles.length; index++) {
        setShowcaseUploadProgress(index + 1);
        uploaded.push(await uploadPageMedia(editingShowcaseFiles[index], 'showcase'));
      }
      const nextPaths = [...editingShowcaseImagePaths, ...uploaded];
      const current = showcase.find(item => item.id === itemId);
      const retainedLegacyUrl = current?.image_url && /^https?:\/\//i.test(current.image_url) && editingShowcaseImageUrls.includes(current.image_url) ? current.image_url : null;
      const showcaseUpdate = { title: editingShowcaseTitle.trim(), description: editingShowcaseDescription.trim() || null, price, image_urls: nextPaths, image_url: retainedLegacyUrl };
      const { error } = await supabase.from('page_showcase').update(showcaseUpdate).eq('id', itemId).eq('page_id', page.id);
      if (error) throw error;
      const removedPaths = (current?.image_urls ?? []).filter(path => !nextPaths.includes(path));
      if (removedPaths.length) await supabase.storage.from('page-media').remove(removedPaths);
      setEditingShowcaseId(null); setEditingShowcaseFiles([]); editingShowcaseFilePreviews.forEach(url => URL.revokeObjectURL(url)); setEditingShowcaseFilePreviews([]);
      setShowcaseMessage('Showcase item updated.'); await loadPage();
    } catch (error) {
      setShowcaseMessage(error instanceof Error ? error.message : 'Could not update this Showcase item. Please try again.');
      if (uploaded.length) await supabase.storage.from('page-media').remove(uploaded);
    } finally { setContentEditBusy(false); setShowcaseUploadProgress(0); }
  };

  const submitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!page || isOwner || reviewBusy || page.settings?.reviews_enabled === false) return;
    setReviewBusy(true); setReviewMessage('');
    const { error } = await supabase.from('page_reviews').insert({ page_id: page.id, reviewer_id: viewerId, rating: Number(reviewRating), comment: reviewComment.trim() || null });
    if (error) setReviewMessage(error.code === '23505' ? 'You have already reviewed this Page.' : 'Could not submit your review. Please try again.');
    else { setReviewComment(''); setReviewMessage('Your review was submitted.'); await loadPage(); }
    setReviewBusy(false);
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
      .ws-remove-dialog-backdrop{position:fixed;inset:0;z-index:4100;display:grid;place-items:center;padding:20px;background:rgba(15,23,42,.42);backdrop-filter:blur(3px)}
      .ws-remove-dialog{width:min(100%,390px);padding:22px;border:1px solid #E5EAF2;border-radius:18px;background:#fff;color:#111827;box-shadow:0 22px 65px rgba(15,23,42,.22);text-align:center}
      .ws-remove-dialog-icon{width:46px;height:46px;display:grid;place-items:center;margin:0 auto 12px;border-radius:50%;background:#FEF2F2;color:#B91C1C;font-size:25px;font-weight:800}
      .ws-remove-dialog h2{margin:0;color:#111827;font-size:18px;font-weight:800}
      .ws-remove-dialog p{margin:9px 0 20px;color:#64748B;font-size:13px;line-height:1.55}
      .ws-remove-dialog-actions{display:flex;justify-content:center;gap:9px}
      .ws-remove-dialog-actions button{min-width:112px;min-height:43px;padding:0 15px;border-radius:10px;font:inherit;font-size:13px;font-weight:750;cursor:pointer}
      .ws-remove-cancel{border:1px solid #DCE3EC;background:#fff;color:#475467}
      .ws-remove-confirm{border:1px solid #DC2626;background:#DC2626;color:#fff}
      .ws-remove-dialog-actions button:disabled{opacity:.6;cursor:wait}
      .ws-visibility-field select{color-scheme:light;background:#fff;color:#111827}
      .ws-visibility-field select option{background:#fff;color:#111827}
      .ws-visibility-schema-note{margin:-7px 0 2px;color:#9A6700;font-size:11px;line-height:1.45}
      .ws-profile-cover img{width:100%;height:100%;object-fit:cover;display:block}
      .ws-profile-identity{position:relative;display:flex;align-items:flex-end;gap:13px;padding:0 14px;margin-top:-42px}
      .ws-profile-avatar{width:104px;height:104px;flex:0 0 104px;overflow:hidden;border:5px solid #fff;border-radius:50%;background:#EFF6FF;color:#1D4ED8;display:grid;place-items:center;font-size:38px;font-weight:800;box-shadow:0 2px 8px rgba(17,24,39,.12)}
      .ws-profile-avatar img{width:100%;height:100%;object-fit:cover}
      .ws-profile-heading{min-width:0;flex:1;padding:0 0 7px}
      .ws-profile-name{margin:0;color:#111827;font-size:23px;line-height:1.15;font-weight:800;overflow-wrap:anywhere}
      .ws-profile-category{display:block;margin-top:5px;color:#6B7280;font-size:13px;font-weight:600}
      .ws-profile-actions{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0;padding:0 4px}
      .ws-page-share-menu-wrap{position:relative;z-index:40}
      .ws-page-share-dismiss{position:fixed;inset:0;z-index:39;border:0;padding:0;background:transparent}
      .ws-page-share-menu{position:absolute;top:calc(100% + 7px);right:0;z-index:41;width:min(270px,calc(100vw - 36px));padding:6px;border:1px solid #E5E7EB;border-radius:13px;background:#fff;box-shadow:0 14px 32px rgba(15,23,42,.17)}
      .ws-page-share-menu button{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:3px;width:100%;min-height:43px;padding:9px 11px;border:0;border-radius:9px;background:#fff;color:#172033;text-align:left;font:inherit;font-size:13px;cursor:pointer}
      .ws-page-share-menu button:hover,.ws-page-share-menu button:focus-visible{background:#EFF6FF;color:#1D4ED8;outline:none}
      .ws-page-share-menu small{font-size:11px;color:#6B7280}

      .ws-profile-action{min-height:42px;padding:9px 14px;border:1px solid #BFDBFE;border-radius:9px;background:#EFF6FF;color:#1D4ED8;font-size:13px;font-weight:750;cursor:pointer}
      .ws-profile-action.primary{border-color:#2563EB;background:#2563EB;color:#fff}
      .ws-profile-stats{display:flex;gap:18px;flex-wrap:wrap;margin:5px 4px 16px;color:#4B5563;font-size:13px}
      .ws-profile-stats strong{color:#111827;font-size:15px}
      .ws-followers-trigger{padding:0;border:0;background:transparent;color:inherit;font:inherit;cursor:pointer;text-align:left}
      .ws-followers-trigger strong{color:#1D4ED8;text-decoration:underline;text-decoration-color:#BFDBFE;text-underline-offset:3px}
      .ws-followers-backdrop{position:fixed;inset:0;z-index:4200;display:grid;place-items:center;padding:18px;background:rgba(15,23,42,.46);backdrop-filter:blur(3px)}
      .ws-followers-dialog{display:flex;flex-direction:column;width:min(100%,430px);max-height:min( min(78dvh,680px),680px);overflow:hidden;border:1px solid #E5EAF2;border-radius:18px;background:#fff;color:#111827;box-shadow:0 22px 65px rgba(15,23,42,.24)}
      .ws-followers-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:17px 18px;border-bottom:1px solid #EEF2F7}
      .ws-followers-head h2{margin:0;font-size:17px;font-weight:800}
      .ws-followers-close{width:36px;height:36px;border:0;border-radius:10px;background:#F3F6FA;color:#475467;font-size:22px;cursor:pointer}
      .ws-followers-list{min-height:90px;overflow:auto;padding:5px 14px 12px}
      .ws-follower-row{display:flex;align-items:center;gap:11px;min-height:65px;padding:9px 3px;border-bottom:1px solid #F1F4F8}
      .ws-follower-avatar{width:42px;height:42px;flex:0 0 42px;display:grid;place-items:center;overflow:hidden;border-radius:50%;background:#EFF6FF;color:#2563EB;font-size:15px;font-weight:800}
      .ws-follower-avatar img{width:100%;height:100%;object-fit:cover}
      .ws-follower-name{min-width:0;display:grid;gap:3px}
      .ws-follower-name strong{overflow:hidden;color:#172033;font-size:13px;text-overflow:ellipsis;white-space:nowrap}
      .ws-follower-name small{color:#64748B;font-size:11px}
      .ws-followers-empty,.ws-followers-error{padding:22px 8px;color:#64748B;text-align:center;font-size:13px}
      .ws-followers-more{display:block;min-height:40px;margin:10px auto 2px;padding:0 16px;border:1px solid #D7E5FA;border-radius:10px;background:#EFF6FF;color:#1D4ED8;font-size:12px;font-weight:750;cursor:pointer}
      .ws-followers-more:disabled{opacity:.6;cursor:wait}
      .ws-profile-tabs{position:sticky;top:0;z-index:100;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:5px;border:1px solid #E5E7EB;border-radius:12px;background:#F8F9FA;box-shadow:0 5px 14px rgba(15,23,42,.08)}
      .ws-profile-tab{min-width:0;min-height:42px;padding:7px 3px;border:0;border-radius:8px;background:transparent;color:#4B5563;font-size:12px;font-weight:750;cursor:pointer}
      .ws-profile-tab[aria-selected=true]{background:#fff;color:#1D4ED8;box-shadow:0 1px 4px rgba(17,24,39,.1)}
      .ws-profile-panel{margin-top:14px;padding:15px;border:1px solid #E5E7EB;border-radius:13px;background:#fff}
      .ws-profile-panel h2{margin:0 0 10px;font-size:17px;line-height:1.3}
      .ws-profile-muted{margin:0;color:#6B7280;font-size:14px;line-height:1.55}
      .ws-profile-item{padding:12px 0;border-bottom:1px solid #F3F4F6}
      .ws-profile-item:last-child{border-bottom:0}
      .ws-profile-item p{margin:5px 0 0;color:#4B5563;font-size:14px;line-height:1.5;white-space:pre-wrap}
      .ws-content-actions{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-top:10px}
      .ws-content-action{min-height:36px;padding:7px 11px;border:1px solid #D7E5FA;border-radius:9px;background:#F1F6FF;color:#1D4ED8;font-size:12px;font-weight:750;cursor:pointer}
      .ws-content-privacy{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:4px 8px;border:1px solid #D7E5FA;border-radius:9px;background:#F8FAFF;color:#475467;font-size:12px;font-weight:750}
      .ws-content-privacy select{max-width:125px;min-height:28px;padding:3px 22px 3px 7px;border:1px solid #D9E1EC;border-radius:7px;background:#fff;color:#1D4ED8;color-scheme:light;font:inherit;font-size:12px;cursor:pointer}
      .ws-content-privacy select:disabled{opacity:.65;cursor:not-allowed}
      .ws-content-action.danger{border-color:#FECACA;background:#FEF2F2;color:#B91C1C}
      .ws-content-editor{display:grid;gap:10px;margin-top:10px;padding:12px;border:1px solid #DCE8FA;border-radius:12px;background:#F8FBFF}
      .ws-content-editor textarea,.ws-content-editor input,.ws-content-editor select{width:100%;min-height:42px;padding:9px 10px;border:1px solid #D9E1EC;border-radius:9px;background:#fff;color:#111827;font:inherit;font-size:14px}
      .ws-content-editor textarea{min-height:85px;resize:vertical}
      .ws-visibility-dropdown{position:relative;display:inline-block;min-width:118px}
      .ws-visibility-dropdown-trigger{width:100%;min-height:36px;display:flex;align-items:center;justify-content:space-between;gap:9px;padding:6px 10px;border:1px solid #D7E5FA;border-radius:9px;background:#FFFFFF;color:#1D4ED8;font:inherit;font-size:12px;font-weight:750;text-align:left;cursor:pointer}
      .ws-visibility-dropdown-trigger:disabled{opacity:.6;cursor:not-allowed}
      .ws-visibility-dropdown-menu{z-index:9999;width:max-content;min-width:190px;padding:5px;border:1px solid #E5E7EB;border-radius:11px;background:#FFFFFF;box-shadow:0 12px 30px rgba(17,24,39,.16);color:#111827;-webkit-overflow-scrolling:touch}
      .ws-visibility-dropdown-option{width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:40px;padding:8px 10px;border:0;border-radius:7px;background:#FFFFFF;color:#111827;font:inherit;font-size:13px;text-align:left;cursor:pointer}
      .ws-visibility-dropdown-option:hover,.ws-visibility-dropdown-option.selected{background:#EFF6FF;color:#1D4ED8}
      .ws-visibility-dropdown-option:disabled{background:#FFFFFF;color:#9CA3AF;cursor:not-allowed}
      .ws-visibility-dropdown-option small{display:block;margin-left:auto;color:#9CA3AF;font-size:10px}
      .ws-visibility-field{display:grid;gap:5px;color:#344054;font-size:12px;font-weight:700}
      .ws-profile-image{display:block;width:100%;max-height:280px;object-fit:cover;border-radius:10px;margin-top:9px}
      .ws-profile-edit{display:grid;gap:12px;margin-top:12px;padding:14px;border:1px solid #BFDBFE;border-radius:12px;background:#F8FBFF}
      .ws-profile-edit label{display:grid;gap:6px;color:#374151;font-size:13px;font-weight:650}
      .ws-profile-edit input,.ws-profile-edit textarea,.ws-profile-edit select{width:100%;min-height:44px;padding:10px;border:1px solid #D1D5DB;border-radius:9px;background:#fff;color:#111827;font:inherit}
      .ws-profile-edit textarea{min-height:80px;resize:vertical}
      .ws-create-post-trigger{width:100%;display:flex;align-items:center;gap:12px;padding:13px 15px;border:1px solid #E5E7EB;border-radius:13px;background:#fff;color:#111827;text-align:left;cursor:pointer;box-shadow:0 1px 3px rgba(17,24,39,.04);transition:border-color .18s,box-shadow .18s}
      .ws-create-post-trigger:hover{border-color:#93C5FD;box-shadow:0 3px 12px rgba(37,99,235,.08)}
      .ws-create-post-plus{width:40px;height:40px;display:grid;place-items:center;flex:0 0 40px;border-radius:12px;background:#EFF6FF;color:#2563EB;font-size:25px;font-weight:400}
      .ws-create-post-copy{display:grid;gap:2px;min-width:0}
      .ws-create-post-copy strong{font-size:14px;font-weight:700}
      .ws-create-post-copy span{font-size:12px;color:#6B7280}
      .ws-post-composer{display:grid;gap:13px;margin-top:10px;padding:14px;border:1px solid #E5E7EB;border-radius:14px;background:#fff;box-shadow:0 4px 18px rgba(17,24,39,.05)}
      .ws-post-composer-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
      .ws-post-composer-head h2{margin:0;font-size:16px;color:#111827}
      .ws-post-close{width:34px;height:34px;border:0;border-radius:10px;background:#F3F4F6;color:#4B5563;font-size:21px;cursor:pointer}
      .ws-post-textarea{width:100%;min-height:104px;padding:12px;border:1px solid #E5E7EB;border-radius:11px;background:#FAFAFA;color:#111827;font:inherit;font-size:14px;resize:vertical;outline:none}
      .ws-post-textarea:focus{border-color:#93C5FD;background:#fff;box-shadow:0 0 0 3px #EFF6FF}
      .ws-post-media-tools{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
      .ws-post-add-photo{display:inline-flex;align-items:center;gap:8px;min-height:42px;padding:0 13px;border:1px dashed #93C5FD;border-radius:11px;background:#F8FBFF;color:#1D4ED8;font-size:13px;font-weight:650;cursor:pointer}
      .ws-post-add-photo:disabled{opacity:.45;cursor:not-allowed}      .ws-post-photo-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
      .ws-post-photo-thumb{position:relative;aspect-ratio:1;overflow:hidden;border-radius:11px;background:#F3F4F6}
      .ws-post-photo-thumb img{width:100%;height:100%;object-fit:cover}
      .ws-post-photo-remove{position:absolute;top:5px;right:5px;width:25px;height:25px;border:0;border-radius:50%;background:rgba(17,24,39,.78);color:#fff;font-size:17px;line-height:1;cursor:pointer}
      .ws-page-upload-progress{display:grid;gap:10px;padding:13px;border:1px solid rgba(59,130,246,.2);border-radius:16px;background:linear-gradient(145deg,rgba(255,255,255,.98),rgba(239,246,255,.9));box-shadow:0 8px 24px rgba(37,99,235,.08),inset 0 1px 0 rgba(255,255,255,.95)}
      .ws-page-upload-progress-top{display:flex;align-items:center;gap:10px;min-width:0}
      .ws-page-upload-progress-icon{width:36px;height:36px;flex:0 0 36px;display:grid;place-items:center;border-radius:12px;background:linear-gradient(145deg,#EAF3FF,#DCEBFF);color:#2563EB}
      .ws-page-upload-progress-copy{display:grid;gap:2px;min-width:0;flex:1}
      .ws-page-upload-progress-copy strong{font-size:13px;font-weight:800;color:#172B4D}
      .ws-page-upload-progress-copy span,.ws-page-upload-progress-current div span{font-size:11px;color:#718096;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .ws-page-upload-progress-top>b{font-size:12px;font-variant-numeric:tabular-nums;color:#2563EB;background:#EFF6FF;border:1px solid #DBEAFE;border-radius:999px;padding:5px 9px}
      .ws-page-upload-progress-track{height:7px;overflow:hidden;border-radius:999px;background:#E7EDF6}
      .ws-page-upload-progress-track span{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#2563EB,#22B8CF);box-shadow:0 0 12px rgba(37,99,235,.28);transition:width .25s ease}
      .ws-page-upload-progress-current{display:flex;align-items:center;gap:10px;min-width:0;padding:8px;border:1px solid #E8EEF7;border-radius:12px;background:rgba(255,255,255,.82)}
      .ws-page-upload-progress-current img,.ws-page-upload-progress-placeholder{width:42px;height:42px;flex:0 0 42px;object-fit:cover;border-radius:9px;background:#EDF3FA}
      .ws-page-upload-progress-current div{display:grid;gap:3px;min-width:0;flex:1}
      .ws-page-upload-progress-current div strong{font-size:12px;color:#24364B}
      .ws-page-upload-spinner{width:19px;height:19px;flex:0 0 19px;border:2px solid #D9E7FA;border-top-color:#2563EB;border-radius:50%;animation:ws-page-upload-spin .75s linear infinite}
      .ws-page-upload-progress>p{margin:0;font-size:11px;color:#8290A3}
      @keyframes ws-page-upload-spin{to{transform:rotate(360deg)}}
      @media(prefers-reduced-motion:reduce){.ws-page-upload-progress-track span,.ws-page-upload-spinner{transition:none;animation:none}}
      .ws-post-publish-row{display:flex;justify-content:flex-end;gap:8px;align-items:center}
      .ws-post-cancel{min-height:42px;padding:0 13px;border:1px solid #E5E7EB;border-radius:9px;background:#fff;color:#4B5563;font-weight:600;cursor:pointer}
      @media(max-width:420px){.ws-post-photo-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.ws-post-composer{padding:12px}}

      @media(max-width:420px){.ws-profile-cover{height:150px}.ws-profile-avatar{width:86px;height:86px;flex-basis:86px}.ws-profile-identity{gap:9px;padding:0 8px;margin-top:-34px}.ws-profile-name{font-size:19px}.ws-profile-category{font-size:12px}.ws-profile-actions{margin-top:12px}.ws-profile-tab{font-size:11px}.ws-profile-panel{padding:12px}}

      .ws-page-profile{color-scheme:light;background:#F8FAFC;min-height:100dvh}
      .ws-profile-back{border:1px solid #DBEAFE!important;border-radius:13px!important;background:#EFF6FF!important;color:#1D4ED8!important}
      .ws-profile-cover{border-radius:16px 16px 0 0;overflow:hidden}
      .ws-profile-identity{padding-left:14px;padding-right:14px}
      .ws-profile-avatar{box-shadow:0 5px 18px rgba(15,23,42,.12)}
      .ws-profile-actions{gap:9px}
      .ws-profile-action{min-height:43px;border-radius:11px;border-color:#D7E5FA;background:#F1F6FF;color:#1D4ED8}
      .ws-profile-action.primary{border-color:#2563EB;background:linear-gradient(135deg,#3478F6,#2563EB);box-shadow:0 4px 10px rgba(37,99,235,.14)}
      .ws-profile-tabs{border-color:#E5EAF2;border-radius:14px;background:#EEF2F7;padding:5px}
      .ws-profile-tab{border-radius:10px;color:#536174}
      .ws-profile-tab[aria-selected=true]{background:#fff;color:#1D4ED8;box-shadow:0 2px 7px rgba(15,23,42,.08)}
      .ws-profile-panel{padding:17px;border-color:#E7ECF3;border-radius:16px;background:#fff;box-shadow:0 3px 12px rgba(15,23,42,.035)}
      .ws-profile-edit{padding:16px;border-color:#DCE8FA;border-radius:15px;background:linear-gradient(145deg,#fff,#F7FAFF)}
      .ws-profile-edit input,.ws-profile-edit textarea,.ws-profile-edit select{min-height:46px;border-color:#D9E1EC;border-radius:11px;background:#fff;color:#111827;color-scheme:light;font-size:15px}
      .ws-profile-edit select{appearance:none;-webkit-appearance:none;padding-right:40px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='%236B7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center}
      .ws-profile-edit select option{background:#fff;color:#111827}
      .ws-profile-edit input:focus,.ws-profile-edit textarea:focus,.ws-profile-edit select:focus{outline:none;border-color:#60A5FA;box-shadow:0 0 0 3px #EFF6FF}
      .ws-profile-item{border-bottom-color:#EEF2F7}
      .ws-create-post-trigger{border-color:#E4EAF2;border-radius:15px;box-shadow:0 3px 12px rgba(15,23,42,.04)}
      .ws-post-composer{border-color:#E4EAF2;border-radius:16px}
      .ws-post-textarea{border-color:#E1E7F0;border-radius:12px;background:#FAFBFD;color-scheme:light}
      .ws-post-add-photo{border-color:#A9C9FF;border-radius:12px;background:#F5F9FF}
      .ws-post-photo-thumb{border-radius:12px}
      .ws-showcase-trigger{width:100%;min-height:70px;display:flex;align-items:center;gap:13px;padding:13px 15px;border:1px solid #DCE7F6;border-radius:16px;background:linear-gradient(135deg,#fff 0%,#F6F9FF 100%);color:#111827;text-align:left;cursor:pointer;box-shadow:0 4px 14px rgba(37,99,235,.06);transition:transform .18s,border-color .18s,box-shadow .18s}
      .ws-showcase-trigger:hover{transform:translateY(-1px);border-color:#93BDF8;box-shadow:0 7px 20px rgba(37,99,235,.11)}
      .ws-showcase-trigger-icon{width:43px;height:43px;display:grid;place-items:center;flex:0 0 43px;border-radius:13px;background:linear-gradient(145deg,#EAF2FF,#DCEAFF);color:#2563EB}
      .ws-showcase-trigger-copy{display:grid;gap:4px;min-width:0;flex:1}
      .ws-showcase-trigger-copy strong{font-size:14px;font-weight:800;color:#172033}
      .ws-showcase-trigger-copy small{font-size:12px;line-height:1.35;color:#64748B}
      .ws-showcase-trigger-arrow{color:#64748B;flex:0 0 auto}
      .ws-showcase-feedback{margin:10px 2px;color:#15803D;font-size:13px;font-weight:650}
      .ws-showcase-form{gap:13px}
      .ws-showcase-form-head{display:flex;align-items:center;justify-content:space-between;gap:12px}
      .ws-showcase-form-head h2{margin:0;color:#172033;font-size:17px}
      .ws-showcase-form-head p{margin:4px 0 0;color:#64748B;font-size:12px}
      .ws-showcase-file-input{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;white-space:nowrap!important;border:0!important}
      .ws-showcase-upload{min-width:0}
      .ws-showcase-choose-file{width:100%;min-height:88px;display:flex;align-items:center;gap:12px;padding:13px;border:1.5px dashed #AFC9EF;border-radius:14px;background:#F8FBFF;color:#1D4ED8;text-align:left;cursor:pointer;transition:border-color .18s,background .18s}
      .ws-showcase-choose-file:hover{border-color:#5795EA;background:#F1F7FF}
      .ws-showcase-upload-icon{width:44px;height:44px;display:grid;place-items:center;flex:0 0 44px;border-radius:12px;background:#EAF2FF;color:#2563EB}
      .ws-showcase-choose-file>span:nth-child(2){display:grid;gap:4px;min-width:0;flex:1}
      .ws-showcase-choose-file strong{font-size:13px;font-weight:750}
      .ws-showcase-choose-file small{font-size:11px;color:#64748B}
      .ws-showcase-browse{padding:8px 11px;border:1px solid #D5E4FA;border-radius:9px;background:#fff;color:#1D4ED8;font-size:12px;font-weight:750}
      .ws-page-media-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:10px 0}
      .ws-page-media-grid .ws-profile-image{width:100%;max-height:360px;aspect-ratio:4/3;object-fit:cover;border-radius:12px;background:#F1F5F9}
      .ws-page-media-grid .ws-profile-image:only-child{grid-column:1/-1;max-height:440px;aspect-ratio:16/9}
      .ws-showcase-photo-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
      .ws-showcase-photo-thumb{position:relative;aspect-ratio:1;overflow:hidden;border-radius:11px;background:#F1F5F9}
      .ws-showcase-photo-thumb img{width:100%;height:100%;object-fit:cover}
      .ws-showcase-photo-thumb button{position:absolute;top:5px;right:5px;width:26px;height:26px;border:0;border-radius:50%;background:rgba(17,24,39,.78);color:#fff;font-size:18px;line-height:1;cursor:pointer}
      .ws-showcase-form-actions{display:flex;justify-content:flex-end;align-items:center;gap:8px}
      @media(max-width:420px){.ws-profile-panel{padding:13px}.ws-profile-edit{padding:13px}.ws-showcase-trigger{padding:12px}.ws-showcase-photo-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.ws-page-media-grid{gap:6px}.ws-showcase-browse{padding:7px 9px}}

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
        {isOwner ? <button className="ws-profile-action primary" type="button" onClick={() => navigate('/pages/' + encodeURIComponent(page.slug || page.id) + '/settings')}>Page Settings</button> : <button className="ws-profile-action primary" type="button" disabled={followBusy} onClick={() => void toggleFollow()}>{followBusy ? 'Please wait…' : following ? 'Unfollow' : 'Follow'}</button>}
        <div className="ws-page-share-menu-wrap">
          <button className="ws-profile-action" type="button" aria-haspopup="menu" aria-expanded={shareMenuOpen} onClick={() => setShareMenuOpen(value=>!value)}>Share <span aria-hidden="true">⌄</span></button>
          {shareMenuOpen && <>
            <button className="ws-page-share-dismiss" type="button" aria-label="Close share menu" onClick={()=>setShareMenuOpen(false)}/>
            <div className="ws-page-share-menu" role="menu" aria-label="Share Page">
              <button type="button" role="menuitem" onClick={()=>void copyPageLink()}><strong>Copy Link</strong></button>
              <button type="button" role="menuitem" onClick={sharePageToHome}><strong>Share on Work-Social Home</strong></button>
              <button type="button" role="menuitem" onClick={sharePageToInbox}><strong>Share on Work-Social Inbox</strong></button>
              <button type="button" role="menuitem" onClick={sharePageOnWhatsApp}><strong>Share on WhatsApp</strong></button>
              <button type="button" role="menuitem" onClick={()=>void sharePageMore()}><strong>More…</strong><small>Other apps on your device</small></button>
            </div>
          </>}
        </div>
      </div>
      {shareMessage && <p className="ws-profile-muted" role="status">{shareMessage}</p>}
      <div className="ws-profile-stats"><button className="ws-followers-trigger" type="button" onClick={openFollowers} aria-label={`View ${followers} Page followers`}><strong>{followers}</strong> Followers</button><span><strong>{page.rate === null ? '—' : formatRate(page.rate)}</strong> Rate</span>{page.location && <span>{page.location}</span>}</div>
      {followersOpen && <div className="ws-followers-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setFollowersOpen(false); }}>
        <section className="ws-followers-dialog" role="dialog" aria-modal="true" aria-labelledby="ws-followers-title">
          <header className="ws-followers-head"><h2 id="ws-followers-title">Followers ({followers})</h2><button className="ws-followers-close" type="button" aria-label="Close followers" onClick={() => setFollowersOpen(false)}>×</button></header>
          <div className="ws-followers-list">
            {followersError ? <p className="ws-followers-error" role="alert">{followersError}</p> : followerRows.length === 0 && followersLoading ? <p className="ws-followers-empty" role="status">Loading followers…</p> : followerRows.length === 0 ? <p className="ws-followers-empty">No followers yet.</p> : followerRows.map(follower => {
              const displayName = follower.display_name?.trim() || follower.username || 'Work Social member';
              return <div className="ws-follower-row" key={follower.id}>
                <span className="ws-follower-avatar">{follower.avatar_url ? <img src={follower.avatar_url} alt="" /> : displayName.charAt(0).toUpperCase()}</span>
                <span className="ws-follower-name"><strong>{displayName}</strong>{follower.username && <small>@{follower.username}</small>}</span>
              </div>;
            })}
            {followersHasMore && <button className="ws-followers-more" type="button" disabled={followersLoading} onClick={() => void loadFollowers()}>{followersLoading ? 'Loading…' : 'Load more'}</button>}
            {followersError && <button className="ws-followers-more" type="button" disabled={followersLoading} onClick={() => void loadFollowers(followerRows.length === 0)}>Try again</button>}
          </div>
        </section>
      </div>}
      <div className="ws-profile-tabs" role="tablist" aria-label="Page sections">{tabs.map(item=><button key={item} type="button" role="tab" className="ws-profile-tab" aria-selected={tab===item} onClick={()=>setTab(item)}>{item}</button>)}</div>
      <section className="ws-profile-panel" role="tabpanel">
        {tab === 'Posts' && <>
          {canCreatePost && <>
            {!showPostComposer ? <button className="ws-create-post-trigger" type="button" onClick={() => { setPostMessage(''); navigate('/pages/' + encodeURIComponent(page.slug || page.id) + '/posts/create'); }}>
              <span className="ws-create-post-plus" aria-hidden="true">＋</span>
              <span className="ws-create-post-copy"><strong>Create a Post</strong><span>Share an update with your followers</span></span>
            </button> : <form className="ws-post-composer" onSubmit={createPost}>
              <div className="ws-post-composer-head"><h2>Create a Post</h2><button className="ws-post-close" type="button" aria-label="Close post editor" disabled={postBusy} onClick={() => setShowPostComposer(false)}>×</button></div>
              <textarea className="ws-post-textarea" aria-label="Post text" placeholder="Share an update about your work or business…" value={postText} onChange={event=>setPostText(event.target.value)} maxLength={3000}/>
              <label className="ws-visibility-field">Who can see this?
                <VisibilityDropdown value={postVisibility} onChange={setPostVisibility} disabledValues={visibilitySchemaAvailable ? [] : ['followers', 'private']} ariaLabel="Post visibility"/>
                <small className="ws-visibility-schema-note">Public is available now. Followers-only and Only Me require the Page privacy database update.</small>
              </label>
              <input ref={postPhotoInput} aria-label="Add up to 10 photos" type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={event=>{
                const selected=Array.from(event.target.files ?? []);
                const valid=selected.filter(isPageImage);
                const remaining=PAGE_IMAGE_MAX_COUNT-postFiles.length;
                const accepted=valid.slice(0,Math.max(0,remaining));
                const messages=[];
                if(selected.some(file=>!PAGE_IMAGE_MIME_TYPES.has(file.type))) messages.push('Only JPG, PNG, WebP and GIF photos are supported.');
                if(selected.some(file=>file.size>PAGE_IMAGE_MAX_BYTES)) messages.push('Each photo must be 20 MB or smaller.');
                if(valid.length>remaining) messages.push('A Page post can contain up to 10 photos.');
                setPostMessage(messages.join(' '));
                setPostFiles(current=>[...current,...accepted]);
                setPostPhotoPreviews(current=>[...current,...accepted.map(file=>URL.createObjectURL(file))]);
                event.target.value='';
              }}/>
              <div className="ws-post-media-tools">
                <button className="ws-post-add-photo" type="button" disabled={postBusy || postFiles.length>=PAGE_IMAGE_MAX_COUNT} onClick={()=>postPhotoInput.current?.click()}>
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/></svg>
                  Add photos
                </button>
                <span className="ws-profile-muted">{postFiles.length}/10 photos · Up to 20 MB each</span>
              </div>
              {postPhotoPreviews.length>0 && <div className="ws-post-photo-grid">{postPhotoPreviews.map((url,index)=><div className="ws-post-photo-thumb" key={url}><img src={url} alt={`Selected photo ${index+1}`}/><button className="ws-post-photo-remove" type="button" disabled={postBusy} aria-label={`Remove photo ${index+1}`} onClick={()=>{URL.revokeObjectURL(url);setPostFiles(current=>current.filter((_,i)=>i!==index));setPostPhotoPreviews(current=>current.filter((_,i)=>i!==index));}}>×</button></div>)}</div>}
              {postBusy && postFiles.length>0 && <PageUploadProgress files={postFiles} previews={postPhotoPreviews} current={postUploadProgress} label="Publishing Page post" />}
              {postMessage && <p className="ws-profile-muted" role="status">{postMessage}</p>}
              <div className="ws-post-publish-row"><button className="ws-post-cancel" type="button" disabled={postBusy} onClick={()=>setShowPostComposer(false)}>Cancel</button><button className="ws-profile-action primary" type="submit" disabled={postBusy}>{postBusy ? 'Posting…' : 'Publish Post'}</button></div>
            </form>}
          </>}
          {posts.length ? posts.map(post=><article className="ws-profile-item" key={post.id}><p>{post.content}</p>{post.media_urls?.length>0 && <div className="ws-page-media-grid">{post.media_urls.map(url=><img key={url} className="ws-profile-image" src={url} alt="Page post media"/>)}</div>}{canManageContent && <div className="ws-content-actions"><button className="ws-content-action" type="button" onClick={()=>startPostEdit(post)}>Edit</button><label className="ws-content-privacy"><VisibilityDropdown value={post.visibility ?? 'public'} onChange={value=>void updatePostPrivacy(post.id,value)} disabled={contentEditBusy} disabledValues={visibilitySchemaAvailable ? [] : ['followers', 'private']} ariaLabel="Post privacy"/></label><button className="ws-content-action danger" type="button" onClick={()=>void deletePagePost(post.id)}>Remove</button></div>}{editingPostId===post.id && <div className="ws-content-editor"><textarea aria-label="Edit post text" value={editingPostText} onChange={event=>setEditingPostText(event.target.value)} maxLength={3000}/><div className="ws-content-actions"><button className="ws-content-action" type="button" disabled={contentEditBusy} onClick={()=>void savePostEdit(post.id)}>{contentEditBusy?'Saving…':'Save changes'}</button><button className="ws-content-action" type="button" onClick={()=>setEditingPostId(null)}>Cancel</button></div></div>}</article>) : <p className="ws-profile-muted">No published posts yet.</p>}
        </>}
        {tab === 'Showcase' && <>
          {canManageContent && !showcaseFormOpen && <button className="ws-showcase-trigger" type="button" onClick={() => { setShowcaseMessage(''); setShowcaseFormOpen(true); }}>
            <span className="ws-showcase-trigger-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14"/><path d="M19 4v4M17 6h4"/></svg></span>
            <span className="ws-showcase-trigger-copy"><strong>Add to Showcase</strong><small>Highlight your products, services or work</small></span>
            <svg className="ws-showcase-trigger-arrow" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
          </button>}
          {showcaseMessage && !showcaseFormOpen && <p className="ws-showcase-feedback" role="status">{showcaseMessage}</p>}
          {canManageContent && showcaseFormOpen && <form className="ws-profile-edit ws-showcase-form" onSubmit={createShowcase}>
            <div className="ws-showcase-form-head"><div><h2>Add to Showcase</h2><p>Share a product, service or work sample.</p></div><button className="ws-post-close" type="button" aria-label="Close Showcase form" disabled={showcaseBusy} onClick={() => { setShowcaseFormOpen(false); setShowcaseMessage(''); }}>×</button></div>
            <label>Title<input value={showcaseTitle} onChange={event=>setShowcaseTitle(event.target.value)} maxLength={100} placeholder="Enter a title" required/></label>
            <label>Description<textarea value={showcaseDescription} onChange={event=>setShowcaseDescription(event.target.value)} maxLength={1000} placeholder="Describe what you are showcasing…"/></label>
            <label>Price (optional)<input value={showcasePrice} onChange={event=>setShowcasePrice(event.target.value)} inputMode="decimal" placeholder="Enter price"/></label>
            <label className="ws-visibility-field">Who can see this?
              <VisibilityDropdown value={showcaseVisibility} onChange={setShowcaseVisibility} disabledValues={visibilitySchemaAvailable ? [] : ['followers', 'private']} ariaLabel="Showcase visibility"/>
              <small className="ws-visibility-schema-note">Public is available now. Followers-only and Only Me require the Page privacy database update.</small>
            </label>
            <div className="ws-showcase-upload">
              <input ref={showcasePhotoInput} className="ws-showcase-file-input" type="file" accept="image/jpeg,image/png,image/webp,image/gif" aria-label="Choose up to 10 Showcase photos" multiple onChange={event=>{
                const selected = Array.from(event.target.files ?? []);
                const valid = selected.filter(isPageImage);
                const remaining = PAGE_IMAGE_MAX_COUNT - showcaseFiles.length;
                const accepted = valid.slice(0, Math.max(0, remaining));
                const messages=[];
                if(selected.some(file=>!PAGE_IMAGE_MIME_TYPES.has(file.type))) messages.push('Only JPG, PNG, WebP and GIF photos are supported.');
                if(selected.some(file=>file.size>PAGE_IMAGE_MAX_BYTES)) messages.push('Each photo must be 20 MB or smaller.');
                if(valid.length>remaining) messages.push('A Showcase item can contain up to 10 photos.');
                setShowcaseMessage(messages.join(' '));
                setShowcaseFiles(current=>[...current,...accepted]);
                setShowcasePhotoPreviews(current=>[...current,...accepted.map(file=>URL.createObjectURL(file))]);
                event.target.value='';
              }}/>
              <p className="ws-profile-muted">{showcaseFiles.length}/10 photos · Up to 20 MB each</p>
              {showcasePhotoPreviews.length ? <div className="ws-showcase-photo-grid">{showcasePhotoPreviews.map((url,index)=><div className="ws-showcase-photo-thumb" key={url}><img src={url} alt={`Selected Showcase photo ${index+1}`}/><button type="button" aria-label={`Remove Showcase photo ${index+1}`} disabled={showcaseBusy} onClick={()=>{URL.revokeObjectURL(url);setShowcaseFiles(current=>current.filter((_,i)=>i!==index));setShowcasePhotoPreviews(current=>current.filter((_,i)=>i!==index));}}>×</button></div>)}</div> : <button className="ws-showcase-choose-file" type="button" onClick={() => showcasePhotoInput.current?.click()}><span className="ws-showcase-upload-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg></span><span><strong>Choose photos</strong><small>JPG, PNG, WebP or GIF · Up to 10 photos, 20 MB each</small></span><span className="ws-showcase-browse">Browse</span></button>}
            </div>
            {showcaseBusy && showcaseFiles.length>0 && <PageUploadProgress files={showcaseFiles} previews={showcasePhotoPreviews} current={showcaseUploadProgress} label="Adding Showcase item" />}
            {!showcaseMediaSchemaAvailable && <p className="ws-visibility-schema-note" role="status">Multi-photo Showcase requires the Pages media migration before publishing.</p>}
            {showcaseMessage && <p className="ws-profile-muted" role="status">{showcaseMessage}</p>}
            <div className="ws-showcase-form-actions"><button className="ws-post-cancel" type="button" disabled={showcaseBusy} onClick={() => { setShowcaseFormOpen(false); setShowcaseTitle(''); setShowcaseDescription(''); setShowcasePrice(''); setShowcaseFiles([]); showcasePhotoPreviews.forEach(url=>URL.revokeObjectURL(url)); setShowcasePhotoPreviews([]); setShowcaseMessage(''); if (showcasePhotoInput.current) showcasePhotoInput.current.value = ''; }}>Cancel</button><button className="ws-profile-action primary" type="submit" disabled={showcaseBusy || !showcaseMediaSchemaAvailable}>{showcaseBusy ? 'Uploading…' : 'Add Showcase Item'}</button></div>
          </form>}
          {showcase.length ? showcase.map(item=><article className="ws-profile-item" key={item.id}><strong>{item.title}</strong>{item.description && <p>{item.description}</p>}{(item.display_image_urls ?? []).length>0 && <div className="ws-page-media-grid">{item.display_image_urls.map((url,index)=><img key={url} className="ws-profile-image" src={url} alt={`${item.title} photo ${index+1}`} />)}</div>}{item.price !== null && <p>Price: {formatRate(item.price)}</p>}{canManageContent && <div className="ws-content-actions"><button className="ws-content-action" type="button" onClick={()=>startShowcaseEdit(item)}>Edit</button><label className="ws-content-privacy"><VisibilityDropdown value={item.visibility ?? 'public'} onChange={value=>void updateShowcasePrivacy(item.id,value)} disabled={contentEditBusy} disabledValues={visibilitySchemaAvailable ? [] : ['followers', 'private']} ariaLabel="Showcase privacy"/></label><button className="ws-content-action danger" type="button" onClick={()=>void deleteShowcaseItem(item.id)}>Remove</button></div>}{editingShowcaseId===item.id && <div className="ws-content-editor"><label className="ws-visibility-field">Title<input value={editingShowcaseTitle} onChange={event=>setEditingShowcaseTitle(event.target.value)} maxLength={100}/></label><label className="ws-visibility-field">Description<textarea value={editingShowcaseDescription} onChange={event=>setEditingShowcaseDescription(event.target.value)} maxLength={1000}/></label><label className="ws-visibility-field">Price (optional)<input value={editingShowcasePrice} onChange={event=>setEditingShowcasePrice(event.target.value)} inputMode="decimal"/></label><div className="ws-showcase-photo-grid">{editingShowcaseImageUrls.map((url,index)=><div className="ws-showcase-photo-thumb" key={`${url}-${index}`}><img src={url} alt={`Showcase photo ${index+1}`}/><button type="button" aria-label={`Remove Showcase photo ${index+1}`} disabled={contentEditBusy} onClick={()=>{setEditingShowcaseImagePaths(current=>current.filter((_,i)=>i!==index));setEditingShowcaseImageUrls(current=>current.filter((_,i)=>i!==index));}}>×</button></div>)}{editingShowcaseFilePreviews.map((url,index)=><div className="ws-showcase-photo-thumb" key={url}><img src={url} alt={`New Showcase photo ${index+1}`}/><button type="button" aria-label={`Remove new Showcase photo ${index+1}`} disabled={contentEditBusy} onClick={()=>{URL.revokeObjectURL(url);setEditingShowcaseFiles(current=>current.filter((_,i)=>i!==index));setEditingShowcaseFilePreviews(current=>current.filter((_,i)=>i!==index));}}>×</button></div>)}</div><input ref={editingShowcasePhotoInput} className="ws-showcase-file-input" type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple aria-label="Add more Showcase photos" onChange={event=>{const selected=Array.from(event.target.files??[]);const valid=selected.filter(isPageImage);const remaining=PAGE_IMAGE_MAX_COUNT-editingShowcaseImagePaths.length-editingShowcaseFiles.length;const accepted=valid.slice(0,Math.max(0,remaining));if(selected.some(file=>!isPageImage(file)))setShowcaseMessage('Choose supported photos up to 20 MB each.');else if(valid.length>remaining)setShowcaseMessage('A Showcase item can contain up to 10 photos.');else setShowcaseMessage('');setEditingShowcaseFiles(current=>[...current,...accepted]);setEditingShowcaseFilePreviews(current=>[...current,...accepted.map(file=>URL.createObjectURL(file))]);event.target.value='';}}/><button className="ws-post-add-photo" type="button" disabled={contentEditBusy || editingShowcaseImagePaths.length+editingShowcaseFiles.length>=PAGE_IMAGE_MAX_COUNT} onClick={()=>editingShowcasePhotoInput.current?.click()}>Add photos</button>{contentEditBusy && editingShowcaseFiles.length>0 && <PageUploadProgress files={editingShowcaseFiles} previews={editingShowcaseFilePreviews} current={showcaseUploadProgress} label="Updating Showcase photos" />}<div className="ws-content-actions"><button className="ws-content-action" type="button" disabled={contentEditBusy} onClick={()=>void saveShowcaseEdit(item.id)}>{contentEditBusy?'Saving…':'Save changes'}</button><button className="ws-content-action" type="button" disabled={contentEditBusy} onClick={()=>{setEditingShowcaseId(null);editingShowcaseFilePreviews.forEach(url=>URL.revokeObjectURL(url));setEditingShowcaseFiles([]);setEditingShowcaseFilePreviews([]);}}>Cancel</button></div></div>}</article>) : <p className="ws-profile-muted">No showcase items yet.</p>}
        </>}
        {tab === 'Reviews' && <>
          {page.settings?.reviews_enabled !== false && !isOwner && <form className="ws-profile-edit" onSubmit={submitReview}><h2>Write a Review</h2>
            <label>Rating<select value={reviewRating} onChange={event=>setReviewRating(event.target.value)}><option value="5">5 - Excellent</option><option value="4">4 - Very Good</option><option value="3">3 - Good</option><option value="2">2 - Fair</option><option value="1">1 - Poor</option></select></label>
            <label>Review<textarea value={reviewComment} onChange={event=>setReviewComment(event.target.value)} maxLength={1000} placeholder="Share your experience…"/></label>
            {reviewMessage && <p className="ws-profile-muted" role="status">{reviewMessage}</p>}
            <button className="ws-profile-action primary" type="submit" disabled={reviewBusy}>{reviewBusy ? 'Submitting…' : 'Submit Review'}</button>
          </form>}
          {reviews.length ? reviews.map(review=><article className="ws-profile-item" key={review.id}><strong>{review.rating} / 5</strong>{review.comment && <p>{review.comment}</p>}</article>) : <p className="ws-profile-muted">No reviews yet.</p>}
        </>}
        {tab === 'About' && <><h2>About</h2><p className="ws-profile-muted">{page.bio || 'No Page description has been added yet.'}</p><div className="ws-profile-item"><strong>City</strong><p>{page.location || 'Not provided'}</p></div><div className="ws-profile-item"><strong>WhatsApp</strong><p>{page.whatsapp || 'Not provided'}</p></div><div className="ws-profile-item"><strong>Rate</strong><p>{formatRate(page.rate)}</p></div></>}
      </section>
    </>}
    {pendingRemoval && <div className="ws-remove-dialog-backdrop" role="presentation" onClick={() => !removalBusy && setPendingRemoval(null)}><section className="ws-remove-dialog" role="alertdialog" aria-modal="true" aria-labelledby="ws-remove-title" aria-describedby="ws-remove-description" onClick={event => event.stopPropagation()}><div className="ws-remove-dialog-icon" aria-hidden="true">!</div><h2 id="ws-remove-title">Remove {pendingRemoval.kind === 'post' ? 'Page post' : 'Showcase item'}?</h2><p id="ws-remove-description">This action cannot be undone. The selected {pendingRemoval.kind === 'post' ? 'post' : 'Showcase item'} will be permanently removed.</p><div className="ws-remove-dialog-actions"><button type="button" className="ws-remove-cancel" disabled={removalBusy} onClick={() => setPendingRemoval(null)}>Cancel</button><button type="button" className="ws-remove-confirm" disabled={removalBusy} onClick={async () => { if (!page || !pendingRemoval || removalBusy) return; setRemovalBusy(true); const target = pendingRemoval; const postToRemove = target.kind === 'post' ? posts.find(item => item.id === target.id) : null; const showcaseToRemove = target.kind === 'showcase' ? showcase.find(item => item.id === target.id) : null; const result = target.kind === 'post' ? await supabase.from('page_posts').delete().eq('id', target.id).eq('page_id', page.id) : await supabase.from('page_showcase').delete().eq('id', target.id).eq('page_id', page.id); setRemovalBusy(false); setPendingRemoval(null); if (result.error) { if (target.kind === 'post') setPostMessage('Could not remove this post. Please try again.'); else setShowcaseMessage('Could not remove this showcase item.'); } else { try { await removePageMedia(target.kind === 'post' ? postToRemove?.media_urls ?? [] : showcaseToRemove?.image_urls ?? []); } catch { if (target.kind === 'post') setPostMessage('Post removed, but some stored photos could not be cleaned up.'); else setShowcaseMessage('Showcase item removed, but some stored photos could not be cleaned up.'); } if (target.kind === 'post') setPostMessage(current => current || 'Post removed.'); else setShowcaseMessage(current => current || 'Showcase item removed.'); await loadPage(); } }}>{removalBusy ? 'Removing…' : 'Remove'}</button></div></section></div>}
    {photoViewer && <div className="ws-photo-viewer" role="dialog" aria-modal="true" aria-label={photoViewer.kind === 'profile' ? 'Profile photo' : 'Cover photo'} onClick={() => setPhotoViewer(null)}>
      <button className="ws-photo-viewer-close" type="button" aria-label="Close full screen photo" onClick={() => setPhotoViewer(null)}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="m18 6-12 12M6 6l12 12"/></svg></button>
      <img src={photoViewer.url} alt={photoViewer.kind === 'profile' ? page?.name ?? 'Profile photo' : (page?.name ?? 'Page') + ' cover'} onClick={event => event.stopPropagation()} />
    </div>}
  </main>;
}