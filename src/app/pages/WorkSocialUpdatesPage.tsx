import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase, supabaseStorageConfig } from '../../lib/supabase/client';
import { navigate } from '../navigationHistory';

type StatusRow = { id: string; profile_id: string; text_content: string | null; media_path: string | null; media_type: 'text'|'image'|'video'; created_at: string; expires_at: string };
type ProfileRow = { id: string; display_name: string | null; username: string | null; avatar_url: string | null };
type StatusView = { status_id: string; viewer_id: string; viewed_at: string };

const BUCKET = 'work-social-status-media';
const timeLabel = (value: string) => new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(value));
const expiryLabel = (value: string) => new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value));
function renderUpdateText(value: string) {
  return value.split(/(https?:\/\/[^\s]+)/g).map((part,index) => {
    if (!/^https?:\/\//i.test(part)) return part;
    try {
      const url = new URL(part);
      const match = url.origin === window.location.origin ? url.pathname.match(/^\/pages\/([^/]+)\/?$/) : null;
      if (match) return <button key={index} type="button" onClick={() => navigate('/pages/'+encodeURIComponent(decodeURIComponent(match[1])))} style={{display:'inline',padding:0,border:0,background:'transparent',color:'#93C5FD',textDecoration:'underline',overflowWrap:'anywhere',font:'inherit',cursor:'pointer'}}>Open shared Page</button>;
      return <a key={index} href={url.toString()} target="_blank" rel="noopener noreferrer" style={{color:'#93C5FD',overflowWrap:'anywhere'}}>{part}</a>;
    } catch { return part; }
  });
}

export function WorkSocialUpdatesPage({ profileId }: { profileId: string }) {
  const [statuses, setStatuses] = useState<StatusRow[]>([]);
  const [profiles, setProfiles] = useState<Record<string, ProfileRow>>({});
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [views, setViews] = useState<StatusView[]>([]);
  const [draft, setDraft] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [active, setActive] = useState<StatusRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [deleteConfirm, setDeleteConfirm] = useState<StatusRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { const params=new URLSearchParams(window.location.search);const raw=params.get('shareUpdate');if(!raw)return;try{const url=new URL(raw);if(url.origin===window.location.origin&&/^\/pages\/[^/]+\/?$/.test(url.pathname)){setDraft('A Page update from Work Social:\n'+url.toString());params.delete('shareUpdate');const query=params.toString();window.history.replaceState(window.history.state,'',window.location.pathname+(query?'?'+query:'')+window.location.hash);}}catch{} }, []);
  const swipeStartX = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const viewerStageRef = useRef<HTMLDivElement>(null);
  const viewerCardRef = useRef<HTMLDivElement>(null);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [videoMuted, setVideoMuted] = useState(false);
  const [videoTime, setVideoTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
  const [viewerFullscreen, setViewerFullscreen] = useState(false);

  useEffect(() => {
    setVideoPlaying(false); setVideoTime(0); setVideoDuration(0); setVideoMuted(false);
    const syncFullscreen = () => setViewerFullscreen(document.fullscreenElement === viewerCardRef.current);
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, [active?.id]);

  const toggleVideoPlayback = async () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) { try { await video.play(); } catch { setError('Video playback start nahi ho saka. Play dobara tap karein.'); } }
    else video.pause();
  };
  const toggleViewerFullscreen = async () => {
    const viewer = viewerCardRef.current;
    if (!viewer) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (viewer.requestFullscreen) await viewer.requestFullscreen();
    } catch { setError('Fullscreen mode is not supported by this browser.'); }
  };
  const formatMediaTime = (seconds: number) => {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const value = Math.floor(seconds);
    return `${Math.floor(value / 60)}:${String(value % 60).padStart(2,'0')}`;
  };

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    const { data, error: statusError } = await supabase.from('work_social_statuses')
      .select('id,profile_id,text_content,media_path,media_type,created_at,expires_at')
      .gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(100);
    if (statusError) { setError(statusError.message); setLoading(false); return; }
    const rows = (data ?? []) as StatusRow[];
    const ids = [...new Set([profileId, ...rows.map(row => row.profile_id)])];
    const profileResult = ids.length ? await supabase.from('profiles').select('id,display_name,username,avatar_url').in('id', ids) : { data: [], error: null };
    if (profileResult.error) { setError(profileResult.error.message); setLoading(false); return; }
    const profileMap = Object.fromEntries(((profileResult.data ?? []) as ProfileRow[]).map(p => [p.id, p]));
    const ownStatusIds = rows.filter(x => x.profile_id === profileId).map(x => x.id);
    const viewResult = ownStatusIds.length ? await supabase.from('work_social_status_views').select('status_id,viewer_id,viewed_at').in('status_id', ownStatusIds) : { data: [], error: null };
    if (viewResult.error) { setError(viewResult.error.message); setLoading(false); return; }
    const viewerIds = [...new Set(((viewResult.data ?? []) as StatusView[]).map(view => view.viewer_id))].filter(id => !profileMap[id]);
    const viewerProfiles = viewerIds.length ? await supabase.from('profiles').select('id,display_name,username,avatar_url').in('id', viewerIds) : { data: [], error: null };
    if (viewerProfiles.error) { setError(viewerProfiles.error.message); setLoading(false); return; }
    const completeProfiles = { ...profileMap, ...Object.fromEntries(((viewerProfiles.data ?? []) as ProfileRow[]).map(p => [p.id, p])) };
    setStatuses(rows); setProfiles(completeProfiles); setViews((viewResult.data ?? []) as StatusView[]); setLoading(false);
  }, [profileId]);

  useEffect(() => {
    void load();
    const channel = supabase.channel(`work-social-statuses:${profileId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'work_social_statuses' }, () => void load())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'work_social_status_views' }, () => void load())
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [load, profileId]);

  useEffect(() => {
    if (!statuses.length) return;
    const nextExpiry = Math.min(...statuses.map(row => new Date(row.expires_at).getTime()));
    const expiryTimer = window.setTimeout(() => {
      const now = Date.now();
      const expiredPaths = new Set(statuses.filter(row => new Date(row.expires_at).getTime() <= now).map(row => row.media_path).filter((path): path is string => !!path));
      setStatuses(current => current.filter(row => new Date(row.expires_at).getTime() > now));
      setActive(current => current && new Date(current.expires_at).getTime() <= now ? null : current);
      setUrls(current => Object.fromEntries(Object.entries(current).filter(([path]) => !expiredPaths.has(path))));
    }, Math.max(0, nextExpiry - Date.now() + 25));
    return () => window.clearTimeout(expiryTimer);
  }, [statuses]);

  const ownStatuses = useMemo(() => statuses.filter(row => row.profile_id === profileId), [statuses, profileId]);
  const statusGroups = useMemo(() => {
    const grouped = new Map<string, StatusRow[]>();
    statuses.forEach(row => grouped.set(row.profile_id, [...(grouped.get(row.profile_id) ?? []), row]));
    return [...grouped.entries()].map(([ownerId, updates]) => ({ ownerId, updates, latest: updates[0] }))
      .sort((a, b) => a.ownerId === profileId ? -1 : b.ownerId === profileId ? 1 : new Date(b.latest.created_at).getTime() - new Date(a.latest.created_at).getTime());
  }, [statuses, profileId]);
  const statusSequence = useMemo(() => statusGroups.flatMap(group => group.updates), [statusGroups]);
  const createStatus = async () => {
    const text = draft.trim();
    if (!text && !file) return;
    setSaving(true); setError(null);
    try {
      let path: string | null = null;
      let mediaType: 'text'|'image'|'video' = 'text';
      if (file) {
        if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) throw new Error('Sirf photo ya video upload karein.');
        if (file.size > 50 * 1024 * 1024) throw new Error('Photo/video 50 MB se chhoti honi chahiye.');
        mediaType = file.type.startsWith('video/') ? 'video' : 'image';
        const extension = file.name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '') || (mediaType === 'video' ? 'mp4' : 'jpg');
        path = `${profileId}/${crypto.randomUUID()}.${extension}`;
        const uploadPath = path;
        if (!uploadPath) throw new Error('Could not create upload path.');
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !sessionData.session?.access_token) throw new Error('Login session expire ho gayi. Dobara sign in karein.');
        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          const encodedPath = uploadPath.split('/').map(encodeURIComponent).join('/');
          xhr.open('POST', `${supabaseStorageConfig.url}/storage/v1/object/${BUCKET}/${encodedPath}`);
          xhr.setRequestHeader('Authorization', `Bearer ${sessionData.session!.access_token}`);
          xhr.setRequestHeader('apikey', supabaseStorageConfig.publishableKey);
          xhr.setRequestHeader('Content-Type', file.type);
          xhr.setRequestHeader('x-upsert', 'false');
          xhr.setRequestHeader('cache-control', 'max-age=3600');
          xhr.upload.onprogress = event => { if (event.lengthComputable) setUploadProgress(Math.round(event.loaded / event.total * 100)); };
          xhr.onload = () => { if (xhr.status >= 200 && xhr.status < 300) resolve(); else { let message = `Upload failed (${xhr.status})`; try { const payload = JSON.parse(xhr.responseText); message = payload.message || payload.error || message; } catch {} reject(new Error(message)); } };
          xhr.onerror = () => reject(new Error('Network error while uploading update.'));
          xhr.onabort = () => reject(new Error('Upload cancelled.'));
          xhr.send(file);
        });
      }
      const { error: insertError } = await supabase.from('work_social_statuses').insert({
        profile_id: profileId, text_content: text || null, media_path: path, media_type: mediaType,
      });
      if (insertError) {
        if (path) await supabase.storage.from(BUCKET).remove([path]);
        throw insertError;
      }
      setDraft(''); setFile(null); if (fileRef.current) fileRef.current.value = '';
      // Publishing is complete once the row is committed; refresh the feed without
      // keeping the publish button stuck behind profile/viewer hydration.
      setSaving(false);
      void load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Update publish nahi ho saka.'); }
    finally { setSaving(false); setUploadProgress(0); }
  };

  const openStatus = async (row: StatusRow) => {
    setError(null);
    if (new Date(row.expires_at).getTime() <= Date.now()) { await load(); return; }
    if (row.media_path) {
      // A signed media URL must expire no later than its Status row.
      const remainingSeconds = Math.floor((new Date(row.expires_at).getTime() - Date.now()) / 1000) - 10;
      if (remainingSeconds <= 0) { setError('This update has expired.'); await load(); return; }
      const { data, error: mediaError } = await supabase.storage.from(BUCKET).createSignedUrl(row.media_path, remainingSeconds);
      if (mediaError || !data?.signedUrl) { setError(mediaError?.message ?? 'Status media could not be opened.'); return; }
      setUrls(current => ({ ...current, [row.media_path as string]: data.signedUrl }));
    }
    setActive(row);
    if (row.profile_id !== profileId) {
      const { error: seenError } = await supabase.from('work_social_status_views').upsert(
        { status_id: row.id, viewer_id: profileId }, { onConflict: 'status_id,viewer_id', ignoreDuplicates: true },
      );
      if (seenError) setError(seenError.message);
      else await load();
    }
  };

  const navigateStatus = async (direction: -1 | 1) => {
    if (!active) return;
    const index = statusSequence.findIndex(row => row.id === active.id);
    const next = statusSequence[index + direction];
    if (next) await openStatus(next);
  };

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); setActive(null); }
      if (event.key === 'ArrowLeft') { event.preventDefault(); void navigateStatus(-1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); void navigateStatus(1); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, statusSequence]);

  const deleteStatus = async (row: StatusRow) => {
    if (row.profile_id !== profileId) return;
    setError(null);
    // Remove the private object first so any previously issued signed URL is revoked.
    if (row.media_path) {
      const { error: storageError } = await supabase.storage.from(BUCKET).remove([row.media_path]);
      if (storageError) { setError(storageError.message); return; }
    }
    const { error: deleteError } = await supabase.from('work_social_statuses').delete().eq('id', row.id).eq('profile_id', profileId);
    if (deleteError) { setError(`Media removed, but the status row could not be deleted: ${deleteError.message}`); await load(); return; }
    setActive(null); setDeleteConfirm(null); await load();
  };

  const displayName = (id: string) => profiles[id]?.display_name || profiles[id]?.username || 'Work Social member';
  const seenBy = (statusId: string) => views.filter(view => view.status_id === statusId);

  return <main className="ws-updates-page">
    <style>{`
      .ws-updates-page{width:100%;max-width:760px;margin:0 auto;padding:16px 14px 28px;color:#111827;font-family:inherit}
      .ws-updates-title{font-size:25px;font-weight:800;letter-spacing:-.03em;margin:4px 0 3px}
      .ws-updates-sub{font-size:14px;color:#6B7280;margin:0 0 16px}
      .ws-status-card{padding:15px;border:1px solid #E5E7EB;border-radius:18px;background:#fff;box-shadow:0 3px 12px rgba(17,24,39,.05);margin-bottom:14px}
      .ws-status-create{display:grid;grid-template-columns:52px minmax(0,1fr);gap:12px;align-items:start}
      .ws-status-avatar{width:50px;height:50px;border-radius:50%;object-fit:cover;background:#DBEAFE;border:2px solid #BFDBFE}
      .ws-status-input{width:100%;min-height:72px;padding:12px;border:1px solid #D1D5DB;border-radius:14px;resize:vertical;font-family:inherit;font-size:15px;font-weight:500;line-height:1.5;color:#111827}
      .ws-status-actions{display:flex;gap:9px;align-items:center;justify-content:flex-end;flex-wrap:wrap;margin-top:10px}
      .ws-status-btn{min-height:44px;padding:0 16px;border:1px solid #BFDBFE;border-radius:999px;background:#EFF6FF;color:#1D4ED8;font-size:14px;font-weight:750}
      .ws-status-publish{background:#2563EB;border-color:#2563EB;color:#fff;min-width:116px}
      .ws-status-list{display:grid;gap:10px}
      .ws-status-row{display:flex;align-items:center;gap:12px;width:100%;min-height:76px;padding:11px;border:1px solid #E5E7EB;border-radius:16px;background:#fff;text-align:left;color:#111827}
      .ws-status-ring{width:54px;height:54px;padding:3px;border:2px solid #2563EB;border-radius:50%;flex:0 0 54px}
      .ws-status-ring img{width:100%;height:100%;border-radius:50%;object-fit:cover}
      .ws-status-name{font-size:15px;font-weight:800;display:block}
      .ws-status-time{font-size:12px;color:#6B7280;display:block;margin-top:4px}
      .ws-status-seen{font-size:12px;color:#1D4ED8;font-weight:700;margin-left:auto;white-space:nowrap}
      .ws-status-error{padding:10px 12px;border-radius:12px;background:#FEF2F2;color:#991B1B;font-size:13px;margin:10px 0}
      .ws-status-viewer{position:fixed;inset:0;z-index:12000;overflow:hidden;background:#070910;color:#fff;touch-action:pan-y}
      .ws-status-viewer-card{position:absolute;inset:0;display:block;width:100%;height:100%;height:100dvh;overflow:hidden;border:0;border-radius:0;padding:0;background:#070910;color:#fff}
      .ws-status-progress{position:absolute;z-index:5;top:calc(8px + env(safe-area-inset-top));left:0;right:0;display:flex;gap:4px;padding:0 12px}
      .ws-status-progress-track{height:3px;flex:1;overflow:hidden;border-radius:99px;background:rgba(255,255,255,.3)}
      .ws-status-progress-track>span{display:block;height:100%;border-radius:99px}
      .ws-status-viewer-head{position:absolute;z-index:5;top:calc(20px + env(safe-area-inset-top));left:0;right:0;display:flex;align-items:center;gap:10px;padding:8px 14px 14px;min-width:0;background:linear-gradient(180deg,rgba(0,0,0,.52),transparent)}
      .ws-status-viewer-avatar{width:38px;height:38px;flex:0 0 38px;object-fit:cover;border-radius:50%;border:1.5px solid rgba(255,255,255,.85);background:#29334A}
      .ws-status-viewer-identity{min-width:0;flex:1}
      .ws-status-viewer-name{display:block;font-size:14px;font-weight:800;line-height:1.25;color:#fff;text-shadow:0 1px 5px #000}
      .ws-status-viewer-time{display:block;margin-top:3px;font-size:11px;color:rgba(255,255,255,.78);text-shadow:0 1px 4px #000}
      .ws-status-viewer-close{display:grid;place-items:center;width:38px;height:38px;flex:0 0 38px;border:1px solid rgba(255,255,255,.28);border-radius:50%;background:rgba(10,12,20,.42);backdrop-filter:blur(12px);color:#fff;font-size:24px;line-height:1}
      .ws-status-viewer-stage{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;width:100%;height:100%;overflow:hidden;padding:0;background:#080B14}
      .ws-status-viewer-backdrop{position:absolute;inset:-28px;width:calc(100% + 56px);height:calc(100% + 56px);object-fit:cover;filter:blur(28px) brightness(.48) saturate(.8);transform:scale(1.04)}
      .ws-status-viewer-media{position:relative;z-index:1;display:block;width:100%;height:100%;max-width:100%;max-height:100%;object-fit:contain;border:0;border-radius:0;background:transparent;flex:1 1 auto;min-height:0}
      .ws-status-viewer-text{position:absolute;z-index:3;left:16px;right:16px;bottom:calc(112px + env(safe-area-inset-bottom));max-height:38%;overflow:auto;margin:0;padding:13px 15px;border:1px solid rgba(255,255,255,.16);border-radius:17px;background:rgba(8,11,20,.58);backdrop-filter:blur(16px);color:#fff;font-size:16px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;text-shadow:0 1px 3px rgba(0,0,0,.4)}
      .ws-status-viewer-nav{position:absolute;top:0;bottom:0;z-index:2;width:24%;border:0;background:transparent;color:transparent}
      .ws-status-viewer-nav.prev{left:0}.ws-status-viewer-nav.next{right:0}
      .ws-status-viewer-nav:focus-visible{outline:2px solid rgba(255,255,255,.8);outline-offset:-4px}
      .ws-status-viewer-foot{position:absolute;z-index:5;left:0;right:0;bottom:0;padding:26px 14px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(0deg,rgba(0,0,0,.76),rgba(0,0,0,.34) 65%,transparent)}
      .ws-status-viewer-meta{display:flex;align-items:center;justify-content:space-between;gap:10px;color:rgba(255,255,255,.76);font-size:11px}
      .ws-status-viewer-actions{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px}
      .ws-status-viewer-action{min-height:38px;padding:0 14px;border:1px solid rgba(255,255,255,.23);border-radius:999px;background:rgba(255,255,255,.13);backdrop-filter:blur(10px);color:#fff;font-size:12px;font-weight:750}
      .ws-status-viewer-action:disabled{opacity:.28}
      .ws-status-viewer-action.delete{border-color:rgba(251,113,133,.4);background:rgba(190,35,70,.25);color:#FDA4AF}
      .ws-status-viewer-seen{max-height:76px;overflow:auto;margin-top:8px;padding:7px 10px;border:1px solid rgba(255,255,255,.15);border-radius:12px;background:rgba(10,12,20,.55);backdrop-filter:blur(12px);color:#fff}
      .ws-status-viewer-seen strong{font-size:11px}
      .ws-status-viewer-seen-row{padding:4px 0;border-bottom:1px solid rgba(255,255,255,.1);font-size:11px}
      .ws-status-viewer-card small{color:rgba(255,255,255,.75)!important}
      .ws-status-video{position:relative;z-index:1;width:100%;height:100%;max-width:100%;max-height:100%;object-fit:contain;background:transparent;display:block}
      .ws-status-video-center{position:absolute;z-index:4;left:50%;top:50%;transform:translate(-50%,-50%);display:grid;place-items:center;width:76px;height:76px;border:1px solid rgba(255,255,255,.42);border-radius:50%;background:rgba(255,255,255,.9);color:#111827;box-shadow:0 12px 38px rgba(0,0,0,.28);font-size:29px;padding-left:4px}
      .ws-status-video-controls{position:absolute;z-index:6;left:0;right:0;bottom:0;display:flex;align-items:center;gap:11px;padding:36px 16px calc(20px + env(safe-area-inset-bottom));background:linear-gradient(0deg,rgba(0,0,0,.78),rgba(0,0,0,.48) 60%,transparent)}
      .ws-status-video-control{display:grid;place-items:center;flex:0 0 34px;width:34px;height:34px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;font-size:17px}
      .ws-status-video-clock{flex:0 0 auto;color:#fff;font-size:11px;font-variant-numeric:tabular-nums;text-shadow:0 1px 3px #000}
      .ws-status-video-seek{min-width:0;flex:1;height:4px;margin:0;accent-color:#fff;cursor:pointer}
      .ws-status-video-controls button:focus-visible,.ws-status-video-seek:focus-visible{outline:2px solid #fff;outline-offset:3px}
      .ws-status-viewer-card:fullscreen{position:fixed;inset:0;width:100vw;height:100vh;background:#05070c}
      .ws-status-viewer-card:fullscreen .ws-status-viewer-stage{position:absolute;inset:0;width:100vw;height:100vh}
      .ws-status-viewer-card:fullscreen .ws-status-viewer-media,.ws-status-viewer-card:fullscreen .ws-status-video{width:100vw;height:100vh;object-fit:contain}
      @media(max-width:480px){.ws-status-video-controls{gap:8px;padding-left:13px;padding-right:13px}.ws-status-video-clock{font-size:10px}.ws-status-video-center{width:68px;height:68px}}
      @media(max-width:480px){.ws-updates-page{padding:12px 10px 24px}.ws-updates-title{font-size:24px}.ws-status-card{padding:12px}.ws-status-row{min-height:78px}}
      @media(prefers-reduced-motion:reduce){.ws-status-viewer *{scroll-behavior:auto!important;transition:none!important}}
      @media(max-width:480px){.ws-updates-page{padding:12px 10px 24px}.ws-updates-title{font-size:24px}.ws-status-card{padding:12px}.ws-status-row{min-height:78px}}
    `}</style>
    <h1 className="ws-updates-title">Updates</h1><p className="ws-updates-sub">My Day stays visible for 24 hours, then expires automatically.</p>
    <section className="ws-status-card" aria-label="Create My Day update">
      <div className="ws-status-create">
        <div className="ws-status-ring"><img className="ws-status-avatar" src={profiles[profileId]?.avatar_url || ''} alt="" /></div>
        <div><strong style={{display:'block',fontSize:16,marginBottom:8}}>My Day</strong><textarea className="ws-status-input" value={draft} onChange={event => setDraft(event.target.value)} placeholder="What's happening today?" maxLength={700}/></div>
      </div>
      {file && <div style={{marginTop:9,fontSize:13,color:'#4B5563'}}>{file.name} <button type="button" onClick={()=>setFile(null)} aria-label="Remove selected media">Remove</button></div>}
      <div className="ws-status-actions">
        <input ref={fileRef} type="file" accept="image/*,video/*" hidden onChange={event=>setFile(event.target.files?.[0]??null)}/>
        <button className="ws-status-btn" type="button" onClick={()=>fileRef.current?.click()}>＋ Photo / Video</button>
        <button className="ws-status-btn ws-status-publish" type="button" disabled={saving||(!draft.trim()&&!file)} onClick={()=>void createStatus()}>{saving?(file?`Uploading ${uploadProgress}%`:'Publishing…'):'Share update'}</button>
      </div>
      {saving && file && <div role="status" aria-live="polite" style={{marginTop:10}}><div style={{display:'flex',justifyContent:'space-between',fontSize:12,color:'#6B7280',marginBottom:5}}><span>Uploading media</span><strong>{uploadProgress}%</strong></div><div style={{height:7,overflow:'hidden',borderRadius:999,background:'#DBEAFE'}}><div style={{height:'100%',width:`${uploadProgress}%`,borderRadius:999,background:'#2563EB',transition:'width .12s linear'}}/></div></div>}
    </section>
    {error && <div className="ws-status-error" role="alert">{error}</div>}
    <section aria-label="Recent updates"><h2 style={{fontSize:17,fontWeight:800,margin:'18px 2px 10px'}}>Recent updates</h2>
      {loading ? <p>Loading updates…</p> : !statusGroups.length ? <div className="ws-status-card" style={{textAlign:'center',color:'#6B7280'}}>No active updates yet. Share the first My Day.</div> : <div className="ws-status-list" aria-label="Updates by people">
        {statusGroups.map(group => <button key={group.ownerId} type="button" className="ws-status-row" onClick={()=>void openStatus(group.latest)} aria-label={`Open ${group.ownerId===profileId?'My Day':displayName(group.ownerId)}, ${group.updates.length} updates`}>
          <span className="ws-status-ring"><img src={profiles[group.ownerId]?.avatar_url || ''} alt=""/></span>
          <span style={{minWidth:0,flex:1}}><span className="ws-status-name">{group.ownerId===profileId?'My Day':displayName(group.ownerId)}</span><span className="ws-status-time">{group.updates.length} update{group.updates.length===1?'':'s'} · {timeLabel(group.latest.created_at)}</span></span>
          <span className="ws-status-seen">{group.updates.length}</span>
        </button>)}
      </div>}
    </section>
    {active && <div className="ws-status-viewer" role="dialog" aria-modal="true" aria-label="Full-screen 24-hour update" onTouchStart={event=>{swipeStartX.current=event.changedTouches[0]?.clientX??null}} onTouchEnd={event=>{const start=swipeStartX.current;swipeStartX.current=null;if(start===null)return;const delta=event.changedTouches[0]?.clientX-start;if(Math.abs(delta)>55)void navigateStatus(delta<0?1:-1)}}>
      <div className="ws-status-viewer-card" ref={viewerCardRef}>
        <div className="ws-status-progress" aria-label={`Update ${statusSequence.findIndex(row=>row.id===active.id)+1} of ${statusSequence.length}`}>
          {statusSequence.map((row,index)=><span className="ws-status-progress-track" key={row.id}><span style={{width:index===statusSequence.findIndex(item=>item.id===active.id)?'100%':index<statusSequence.findIndex(item=>item.id===active.id)?'100%':'0%',background:index<=statusSequence.findIndex(item=>item.id===active.id)?'#A78BFA':'rgba(255,255,255,.18)'}}/></span>)}
        </div>
        <header className="ws-status-viewer-head">
          <img className="ws-status-viewer-avatar" src={profiles[active.profile_id]?.avatar_url || ''} alt=""/>
          <div className="ws-status-viewer-identity"><strong className="ws-status-viewer-name">{active.profile_id===profileId?'My Day':displayName(active.profile_id)}</strong><span className="ws-status-viewer-time">{timeLabel(active.created_at)} · {statusSequence.findIndex(row=>row.id===active.id)+1} of {statusSequence.length}</span></div>
          <button className="ws-status-viewer-close" type="button" onClick={()=>setActive(null)} aria-label="Close update viewer">×</button>
        </header>
        <div className="ws-status-viewer-stage" ref={viewerStageRef}>
          {active.media_path && urls[active.media_path] && (active.media_type==='video' ? <><video key={active.id} ref={videoRef} className="ws-status-video" src={urls[active.media_path]} playsInline autoPlay muted={videoMuted} onLoadedMetadata={event=>setVideoDuration(event.currentTarget.duration || 0)} onTimeUpdate={event=>setVideoTime(event.currentTarget.currentTime)} onPlay={()=>setVideoPlaying(true)} onPause={()=>setVideoPlaying(false)} onEnded={()=>setVideoPlaying(false)} onClick={()=>void toggleVideoPlayback()}/>{!videoPlaying && <button type="button" className="ws-status-video-center" onClick={()=>void toggleVideoPlayback()} aria-label="Play video">▶</button>}<div className="ws-status-video-controls"><button type="button" className="ws-status-video-control" onClick={()=>void toggleVideoPlayback()} aria-label={videoPlaying?'Pause video':'Play video'}>{videoPlaying?'Ⅱ':'▶'}</button><span className="ws-status-video-clock">{formatMediaTime(videoTime)}</span><input className="ws-status-video-seek" type="range" min="0" max={Math.max(videoDuration,0.1)} step="0.1" value={Math.min(videoTime,videoDuration || 0)} aria-label="Seek video" onChange={event=>{const next=Number(event.target.value);if(videoRef.current){videoRef.current.currentTime=next;setVideoTime(next);}}}/><span className="ws-status-video-clock">{formatMediaTime(videoDuration)}</span><button type="button" className="ws-status-video-control" onClick={()=>setVideoMuted(current=>!current)} aria-label={videoMuted?'Unmute video':'Mute video'}>{videoMuted?'◖':'◖))'}</button><button type="button" className="ws-status-video-control" onClick={()=>void toggleViewerFullscreen()} aria-label={viewerFullscreen?'Exit fullscreen':'Enter fullscreen'}>{viewerFullscreen?'⤢':'⛶'}</button></div></> : <><img className="ws-status-viewer-backdrop" src={urls[active.media_path]} alt="" aria-hidden="true"/><img className="ws-status-viewer-media" src={urls[active.media_path]} alt="Status media"/></>)}
          {!active.media_path && active.text_content && <div className="ws-status-viewer-text" style={{position:'static',maxHeight:'80%',margin:'auto',fontSize:22,textAlign:'center',background:'transparent',border:0,backdropFilter:'none'}}>{renderUpdateText(active.text_content)}</div>}
          {active.media_path && active.text_content && <p className="ws-status-viewer-text">{renderUpdateText(active.text_content)}</p>}
          <button className="ws-status-viewer-nav prev" type="button" aria-label="Previous update" disabled={statusSequence.findIndex(row=>row.id===active.id)<=0} onClick={()=>void navigateStatus(-1)}/>
          <button className="ws-status-viewer-nav next" type="button" aria-label="Next update" disabled={statusSequence.findIndex(row=>row.id===active.id)>=statusSequence.length-1} onClick={()=>void navigateStatus(1)}/>
        </div>
        <footer className="ws-status-viewer-foot">
          <div className="ws-status-viewer-meta"><span>Posted {timeLabel(active.created_at)}</span><span>Expires {expiryLabel(active.expires_at)}</span></div>
          {active.profile_id===profileId && <section className="ws-status-viewer-seen" aria-label="Seen list for this update">
            <strong>Seen by · {seenBy(active.id).length}</strong>
            {seenBy(active.id).length ? seenBy(active.id).map(view=><div className="ws-status-viewer-seen-row" key={view.viewer_id}>{displayName(view.viewer_id)} <small>{timeLabel(view.viewed_at)}</small></div>) : <p style={{margin:'5px 0 0',fontSize:11,color:'rgba(255,255,255,.65)'}}>No one has seen this update yet.</p>}
          </section>}
          <div className="ws-status-viewer-actions">
            <button className="ws-status-viewer-action" type="button" disabled={statusSequence.findIndex(row=>row.id===active.id)<=0} onClick={()=>void navigateStatus(-1)}>Previous</button>
            {active.profile_id===profileId && <button className="ws-status-viewer-action delete" type="button" onClick={()=>setDeleteConfirm(active)}>Delete</button>}
            <button className="ws-status-viewer-action" type="button" disabled={statusSequence.findIndex(row=>row.id===active.id)>=statusSequence.length-1} onClick={()=>void navigateStatus(1)}>Next</button>
          </div>
        </footer>
      </div>
    </div>}
    {deleteConfirm && <div role="dialog" aria-modal="true" aria-label="Confirm delete update" style={{position:'fixed',inset:0,zIndex:9500,display:'grid',placeItems:'center',padding:18,background:'rgba(0,0,0,.55)'}}><div style={{width:'min(360px,100%)',padding:20,borderRadius:18,background:'#fff',color:'#111827',boxShadow:'0 20px 60px rgba(0,0,0,.25)'}}><strong style={{fontSize:18}}>Delete this update?</strong><p style={{fontSize:14,color:'#6B7280',lineHeight:1.5}}>Are you sure you want to delete this My Day update? This cannot be undone.</p><div style={{display:'flex',justifyContent:'flex-end',gap:9,marginTop:18}}><button type="button" className="ws-status-btn" onClick={()=>setDeleteConfirm(null)}>No</button><button type="button" className="ws-status-btn" style={{background:'#DC2626',color:'#fff',borderColor:'#DC2626'}} onClick={()=>void deleteStatus(deleteConfirm)}>Yes, delete</button></div></div></div>}
  </main>;
}
