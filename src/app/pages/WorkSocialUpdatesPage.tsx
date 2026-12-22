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
  const [composerOpen, setComposerOpen] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [deleteConfirm, setDeleteConfirm] = useState<StatusRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { const params=new URLSearchParams(window.location.search);const raw=params.get('shareUpdate');if(!raw)return;try{const url=new URL(raw);if(url.origin===window.location.origin&&/^\/pages\/[^/]+\/?$/.test(url.pathname)){setDraft('A Page update from Work Social:\n'+url.toString());setComposerOpen(true);params.delete('shareUpdate');const query=params.toString();window.history.replaceState(window.history.state,'',window.location.pathname+(query?'?'+query:'')+window.location.hash);}}catch{} }, []);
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
      setDraft(''); setFile(null); setComposerOpen(false); if (fileRef.current) fileRef.current.value = '';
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

  useEffect(() => {
    if (!composerOpen || active || saving) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); setComposerOpen(false); } };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [composerOpen, active, saving]);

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
      .ws-updates-hero{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:4px 0 18px}
      .ws-updates-heading{display:flex;align-items:center;gap:12px;min-width:0}
      .ws-updates-mark{width:48px;height:48px;flex:0 0 48px;display:grid;place-items:center;border-radius:16px;background:linear-gradient(140deg,#2563EB,#7255E8 68%,#A855F7);box-shadow:0 8px 20px rgba(72,91,220,.22);color:#fff;font-size:14px;font-weight:950}
      .ws-updates-title{font-size:25px;font-weight:900;letter-spacing:-.04em;margin:0 0 3px;color:#111827}
      .ws-updates-sub{font-size:12px;line-height:1.45;color:#64748B;margin:0}
      .ws-updates-share-trigger{min-height:46px;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:0 16px;border:1px solid rgba(255,255,255,.45);border-radius:15px;background:linear-gradient(125deg,#2563EB,#5B55E8 62%,#8652D9);box-shadow:0 8px 18px rgba(56,92,211,.25),inset 0 1px 0 rgba(255,255,255,.3);color:#fff;font-size:13px;font-weight:850;white-space:nowrap;cursor:pointer}
      .ws-updates-share-trigger:active{transform:translateY(1px) scale(.98)}
      .ws-my-day-summary{display:flex;align-items:center;gap:12px;padding:14px 15px;border:1px solid #E4E9F5;border-radius:20px;background:linear-gradient(115deg,#fff,#F4F7FF 58%,#F8F3FF);box-shadow:0 8px 22px rgba(38,57,112,.055)}
      .ws-my-day-avatar{width:48px;height:48px;flex:0 0 48px;display:grid;place-items:center;overflow:hidden;border:2px solid #fff;border-radius:50%;background:linear-gradient(140deg,#DBEAFE,#EDE9FE);box-shadow:0 0 0 2px #A5B4FC;color:#3156C9;font-weight:900}
      .ws-my-day-avatar img{width:100%;height:100%;object-fit:cover}
      .ws-my-day-copy{display:flex;flex:1;min-width:0;flex-direction:column;gap:4px}
      .ws-my-day-copy strong{font-size:15px;font-weight:900;color:#172033}
      .ws-my-day-copy span{font-size:11px;color:#64748B;font-weight:600}
      .ws-my-day-expiry{display:inline-flex;align-items:center;gap:5px;padding:7px 10px;border:1px solid #DCE5FF;border-radius:999px;background:#EEF3FF;color:#435FC4;font-size:10px;font-weight:850}
      .ws-update-composer-backdrop{position:fixed;inset:0;z-index:16000;display:grid;place-items:center;padding:18px;box-sizing:border-box;background:rgba(12,18,36,.58);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);overscroll-behavior:contain}
      .ws-update-composer{width:min(480px,100%);max-height:min(86dvh,760px);display:flex;flex-direction:column;overflow:hidden;border:1px solid rgba(255,255,255,.75);border-radius:26px;background:linear-gradient(145deg,#fff,#F7F9FF 58%,#F8F4FF);box-shadow:0 28px 90px rgba(10,20,55,.32),inset 0 1px 0 #fff;color:#172033;animation:ws-update-composer-in .2s ease-out}
      @keyframes ws-update-composer-in{from{opacity:0;transform:translateY(12px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}
      .ws-update-composer-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:22px 22px 16px;border-bottom:1px solid #E9ECF5;background:linear-gradient(115deg,rgba(232,241,255,.8),rgba(246,239,255,.75))}
      .ws-update-composer-kicker{display:block;margin-bottom:7px;color:#5269C8;font-size:9px;font-weight:950;letter-spacing:.14em}
      .ws-update-composer-head h2{margin:0;color:#172033;font-size:22px;line-height:1.15;font-weight:950;letter-spacing:-.045em}
      .ws-update-composer-head p{margin:6px 0 0;color:#64748B;font-size:12px;line-height:1.45}
      .ws-update-composer-close{width:36px;height:36px;flex:0 0 36px;display:grid;place-items:center;border:1px solid #E0E6F2;border-radius:12px;background:rgba(255,255,255,.8);color:#475569;font-size:23px;line-height:1}
      .ws-update-composer-body{min-height:0;overflow:auto;padding:18px 22px 8px;overscroll-behavior:contain}
      .ws-update-field-label{display:block;margin:0 0 8px;color:#334155;font-size:12px;font-weight:850}
      .ws-update-composer-input{display:block;min-height:112px;max-height:30dvh;resize:vertical;border:1px solid #DCE3F0;border-radius:16px;background:rgba(255,255,255,.9);box-shadow:inset 0 1px 2px rgba(15,23,42,.035);font-size:14px;line-height:1.55;outline:none}
      .ws-update-composer-input:focus{border-color:#7797F5;box-shadow:0 0 0 3px rgba(59,130,246,.12)}
      .ws-update-media-picker{width:100%;min-height:64px;display:flex;align-items:center;gap:12px;margin-top:13px;padding:10px 13px;border:1px solid #E0E7F5;border-radius:16px;background:linear-gradient(110deg,#F1F6FF,#F8F3FF);color:#26375F;text-align:left}
      .ws-update-media-icon{width:40px;height:40px;flex:0 0 40px;display:grid;place-items:center;border-radius:13px;background:linear-gradient(140deg,#397DF3,#7956DF);box-shadow:0 5px 12px rgba(64,91,211,.2);color:#fff;font-size:24px}
      .ws-update-media-picker>span:nth-child(2){display:flex;flex:1;min-width:0;flex-direction:column;gap:4px}
      .ws-update-media-picker strong{font-size:12px;font-weight:900}
      .ws-update-media-picker small{color:#718096;font-size:10px;font-weight:600}
      .ws-update-media-arrow{color:#6575B7;font-size:24px}
      .ws-update-selected-file{display:flex;align-items:center;gap:10px;margin-top:10px;padding:10px;border:1px solid #DDE6F5;border-radius:14px;background:#fff}
      .ws-update-file-icon{width:34px;height:34px;display:grid;place-items:center;border-radius:11px;background:#EDE9FE;color:#6552C9}
      .ws-update-selected-file>span:nth-child(2){display:flex;flex:1;min-width:0;flex-direction:column;gap:3px}
      .ws-update-selected-file strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#334155;font-size:11px}
      .ws-update-selected-file small{color:#94A3B8;font-size:10px}
      .ws-update-selected-file button{border:0;background:transparent;color:#D14365;font-size:11px;font-weight:850}
      .ws-update-upload{margin-top:14px;padding:10px 12px;border:1px solid #DCE7FF;border-radius:13px;background:#F3F7FF}
      .ws-update-upload>div:first-child{display:flex;justify-content:space-between;margin-bottom:7px;color:#52617C;font-size:11px}
      .ws-update-upload strong{color:#315EC9}
      .ws-update-upload-track{height:6px;overflow:hidden;border-radius:99px;background:#DCE7FF}
      .ws-update-upload-track i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#347CF4,#7955DD);transition:width .12s linear}
      .ws-update-composer-actions{display:flex;justify-content:flex-end;gap:9px;padding:14px 22px max(16px,env(safe-area-inset-bottom));border-top:1px solid #E8ECF5;background:rgba(255,255,255,.72)}
      .ws-update-cancel,.ws-update-publish{min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:0 19px;border-radius:14px;font-size:12px;font-weight:900}
      .ws-update-cancel{border:1px solid #D8E0EF;background:#fff;color:#526078}
      .ws-update-publish{border:1px solid rgba(255,255,255,.55);background:linear-gradient(125deg,#2563EB,#5B55E8 62%,#8751D9);box-shadow:0 7px 16px rgba(64,86,206,.25),inset 0 1px 0 rgba(255,255,255,.25);color:#fff}
      .ws-update-publish:disabled{opacity:.48;box-shadow:none}
      @media(max-width:480px){.ws-updates-page{padding:12px 10px 24px}.ws-updates-hero{gap:8px}.ws-updates-mark{width:42px;height:42px;flex-basis:42px;border-radius:14px}.ws-updates-title{font-size:22px}.ws-updates-sub{max-width:210px;font-size:10px}.ws-updates-share-trigger{min-height:42px;padding:0 12px;border-radius:13px;font-size:11px}.ws-update-composer-backdrop{align-items:end;padding:10px 10px max(10px,env(safe-area-inset-bottom))}.ws-update-composer{max-height:calc(var(--ws-visual-viewport-height,100dvh) - 20px);border-radius:24px}.ws-update-composer-head{padding:18px 17px 13px}.ws-update-composer-head h2{font-size:20px}.ws-update-composer-body{padding:15px 17px 8px}.ws-update-composer-actions{padding:12px 17px max(14px,env(safe-area-inset-bottom))}.ws-update-cancel,.ws-update-publish{flex:1;padding:0 10px}}
      @media(prefers-reduced-motion:reduce){.ws-update-composer{animation:none}}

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
      .ws-updates-page .ws-updates-title{font-size:25px;font-weight:900;letter-spacing:-.04em;margin:0 0 3px;color:#111827}
      .ws-updates-page .ws-updates-sub{font-size:12px;line-height:1.45;color:#64748B;margin:0}
      .ws-updates-page .ws-my-day-summary{padding:14px 15px;border:1px solid #E4E9F5;border-radius:20px;background:linear-gradient(115deg,#fff,#F4F7FF 58%,#F8F3FF);box-shadow:0 8px 22px rgba(38,57,112,.055)}
      @media(max-width:480px){.ws-updates-page .ws-updates-title{font-size:22px}.ws-updates-page .ws-updates-sub{font-size:10px}}
      /* Soft Colorful Premium 2027 — Updates page and Recent updates cards */
      .ws-updates-page{max-width:760px;min-height:100%;padding:18px 14px 34px;background:radial-gradient(ellipse at 4% 0%,rgba(219,234,254,.62),transparent 34%),radial-gradient(ellipse at 100% 10%,rgba(237,233,254,.56),transparent 32%),#F8FAFC;border-radius:22px;box-sizing:border-box}
      .ws-updates-hero{align-items:flex-start;margin:2px 0 16px}
      .ws-updates-heading{gap:10px}
      .ws-updates-mark{width:42px;height:42px;flex-basis:42px;border-radius:14px;background:linear-gradient(145deg,#4388F5 0%,#6672E9 58%,#9A75E8 100%);box-shadow:0 7px 16px rgba(80,103,211,.19);font-size:12px}
      .ws-updates-title{font-size:23px;line-height:1.12;letter-spacing:-.045em}
      .ws-updates-sub{max-width:300px;font-size:10.5px;line-height:1.4}
      .ws-updates-share-trigger{min-height:42px;padding:0 13px;border-radius:13px;font-size:11px;box-shadow:0 6px 15px rgba(56,92,211,.2),inset 0 1px 0 rgba(255,255,255,.34)}
      .ws-my-day-summary{min-height:70px;padding:11px 13px!important;gap:11px;border-color:#E4E8F5!important;border-radius:18px!important;background:linear-gradient(112deg,#FFFFFF 0%,#F1F6FF 58%,#F7F1FF 100%)!important;box-shadow:0 7px 18px rgba(54,74,133,.055),inset 0 1px 0 #fff!important}
      .ws-my-day-avatar{width:44px;height:44px;flex-basis:44px;box-shadow:0 0 0 2px #B7C6FA,0 4px 10px rgba(82,105,186,.12)}
      .ws-my-day-copy{gap:3px}
      .ws-my-day-copy strong{font-size:14px;letter-spacing:-.02em}
      .ws-my-day-copy span{font-size:10.5px}
      .ws-my-day-expiry{padding:6px 9px;border-color:#DCE5FF;background:linear-gradient(120deg,#EDF4FF,#F2EEFF);color:#4F5FC0;font-size:10px}
      .ws-updates-recent{margin-top:21px}
      .ws-updates-section-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 2px 11px}
      .ws-updates-section-head h2{margin:0;color:#172033;font-size:16px;line-height:1.2;font-weight:900;letter-spacing:-.035em}
      .ws-updates-section-head p{margin:4px 0 0;color:#8792A6;font-size:10px;line-height:1.3;font-weight:550}
      .ws-updates-people-count{display:inline-flex;align-items:center;min-height:25px;padding:0 9px;border:1px solid #E5E8F4;border-radius:999px;background:rgba(255,255,255,.8);color:#65718B;font-size:9px;font-weight:800;white-space:nowrap}
      .ws-status-list{gap:8px}
      .ws-status-row{position:relative;min-height:76px;gap:11px;padding:10px 11px;border:1px solid #E7EAF3;border-radius:17px;background:linear-gradient(110deg,#FFFFFF 0%,#FFFFFF 72%,#F8F7FF 100%);box-shadow:0 4px 12px rgba(44,61,104,.035),inset 0 1px 0 #fff;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease}
      .ws-status-row:active{transform:scale(.99);border-color:#C9D5F8;box-shadow:0 6px 16px rgba(66,86,151,.09)}
      .ws-status-row:focus-visible{outline:3px solid rgba(91,112,221,.28);outline-offset:2px}
      .ws-status-row.is-my-day{border-color:#DCE3FB;background:linear-gradient(112deg,#FFFFFF 0%,#F5F8FF 64%,#F7F1FF 100%)}
      .ws-status-ring{width:49px;height:49px;flex-basis:49px;padding:2.5px;border:0;background:conic-gradient(from 20deg,#F0A7D1,#9A86F0,#75B5F5,#80D5C6,#F0A7D1);box-shadow:0 3px 9px rgba(102,103,191,.13)}
      .ws-status-ring img,.ws-status-ring .ws-status-avatar-fallback{display:grid;width:100%;height:100%;border:2px solid #fff;border-radius:50%;object-fit:cover}
      .ws-status-avatar-fallback{place-items:center;background:linear-gradient(145deg,#DCEBFF,#EDE6FF);color:#5266BD;font-size:16px;font-weight:900}
      .ws-status-row-copy{display:flex;min-width:0;flex:1;flex-direction:column;gap:5px}
      .ws-status-name{overflow:hidden;color:#202A40;font-size:13px;font-weight:850;line-height:1.2;text-overflow:ellipsis;white-space:nowrap}
      .ws-status-row-meta{display:flex;align-items:center;gap:8px;min-width:0}
      .ws-status-kind{display:inline-flex;align-items:center;gap:4px;flex:0 0 auto;padding:3px 6px;border:1px solid #E5E7F7;border-radius:7px;background:#F2F1FF;color:#625EB4;font-size:9px;font-weight:800;line-height:1.2}
      .ws-status-kind>span{font-size:9px}
      .ws-status-time{display:block;min-width:0;margin:0;overflow:hidden;color:#8290A4;font-size:9.5px;font-weight:600;text-overflow:ellipsis;white-space:nowrap}
      .ws-status-count{display:grid;place-items:center;min-width:24px;height:24px;padding:0 6px;border:1px solid #DDE6FB;border-radius:9px;background:#EEF4FF;color:#4D65C7;font-size:10px;font-weight:900;font-variant-numeric:tabular-nums}
      .ws-status-row-arrow{display:grid;place-items:center;width:18px;height:24px;color:#A2ACC0;font-size:22px;font-weight:400;line-height:1}
      .ws-updates-state{display:flex;align-items:center;justify-content:center;min-height:84px;padding:18px;border:1px solid #E7EAF3;border-radius:17px;background:rgba(255,255,255,.86);color:#8290A4;font-size:11px;text-align:center}
      .ws-updates-empty{flex-direction:column;gap:5px;padding:24px 18px}
      .ws-updates-empty-mark{display:grid;place-items:center;width:38px;height:38px;margin-bottom:3px;border-radius:13px;background:linear-gradient(145deg,#E7F0FF,#F0E9FF);color:#6675D3;font-size:19px}
      .ws-updates-empty strong{color:#27324A;font-size:13px;font-weight:850}
      .ws-updates-empty p{max-width:240px;margin:0;color:#8490A4;font-size:10px;line-height:1.45}
      @media(max-width:480px){
        .ws-updates-page{padding:13px 10px 26px;border-radius:18px}
        .ws-updates-hero{gap:8px;margin-bottom:13px}
        .ws-updates-heading{gap:8px}
        .ws-updates-mark{width:38px;height:38px;flex-basis:38px;border-radius:12px}
        .ws-updates-title{font-size:21px}
        .ws-updates-sub{max-width:190px;font-size:9px}
        .ws-updates-share-trigger{min-height:40px;padding:0 10px;border-radius:12px;font-size:10px}
        .ws-my-day-summary{min-height:64px;padding:9px 11px!important;border-radius:16px!important}
        .ws-my-day-avatar{width:41px;height:41px;flex-basis:41px}
        .ws-updates-recent{margin-top:18px}
        .ws-updates-section-head h2{font-size:15px}
        .ws-status-row{min-height:70px;padding:9px;border-radius:15px}
        .ws-status-ring{width:45px;height:45px;flex-basis:45px}
        .ws-status-row-meta{gap:6px}
        .ws-status-kind{padding:3px 5px;font-size:8px}
        .ws-status-time{font-size:8.5px}
      }
      @media(max-width:360px){
        .ws-updates-title{font-size:20px}
        .ws-updates-sub{max-width:158px}
        .ws-updates-share-trigger{padding:0 8px;font-size:9px}
        .ws-status-row{gap:8px}
        .ws-status-ring{width:42px;height:42px;flex-basis:42px}
        .ws-status-count{min-width:21px;height:22px;padding:0 4px}
        .ws-status-row-arrow{width:12px}
      }
      @media(prefers-reduced-motion:reduce){.ws-status-row{transition:none}}
      /* Updates hero — soft lavender/blue identity with calm, readable copy. */
      .ws-updates-page .ws-updates-hero{
        position:relative;isolation:isolate;align-items:center;gap:12px;
        margin:2px 0 14px;padding:12px 12px 12px 13px;
        border:1px solid #E4E8F7;border-radius:19px;
        background:linear-gradient(112deg,#F0F6FF 0%,#F5F2FF 58%,#FBF7FF 100%);
        box-shadow:0 7px 18px rgba(76,91,153,.055),inset 0 1px 0 rgba(255,255,255,.94);
      }
      .ws-updates-page .ws-updates-hero::after{
        content:"";position:absolute;z-index:-1;right:-22px;top:-34px;width:112px;height:112px;
        border-radius:50%;background:radial-gradient(circle,rgba(190,201,255,.28),rgba(190,201,255,0) 72%);
        pointer-events:none;
      }
      .ws-updates-page .ws-updates-heading{gap:10px}
      .ws-updates-page .ws-updates-mark{
        width:40px;height:40px;flex-basis:40px;border:1px solid rgba(255,255,255,.9);
        border-radius:14px;background:linear-gradient(145deg,#DCEBFF 0%,#E9E5FF 100%);
        box-shadow:0 4px 11px rgba(99,116,190,.12),inset 0 1px 0 #fff;
        color:#596BC4;font-size:12px;font-weight:900;
      }
      .ws-updates-page .ws-updates-title{color:#28365D;font-size:22px;letter-spacing:-.04em}
      .ws-updates-page .ws-updates-sub{max-width:270px;color:#7180A0;font-size:10px;font-weight:600;line-height:1.5}
      .ws-updates-page .ws-updates-share-trigger{
        position:relative;z-index:1;min-height:40px;padding:0 12px;
        border:1px solid rgba(255,255,255,.92);border-radius:13px;
        background:linear-gradient(125deg,#668EF0 0%,#7779E8 58%,#9879DE 100%);
        box-shadow:0 5px 13px rgba(91,111,207,.2),inset 0 1px 0 rgba(255,255,255,.34);
        color:#fff;font-size:10.5px;font-weight:850;
      }
      .ws-updates-page .ws-my-day-copy strong{color:#34436C;font-size:14px;font-weight:850}
      .ws-updates-page .ws-my-day-copy span{color:#7C89A5;font-size:10.5px;font-weight:600}
      .ws-updates-page .ws-my-day-expiry{
        border:1px solid #E1E5FA;background:linear-gradient(120deg,#F0F4FF,#F4F0FF);
        color:#6975C4;font-weight:850;
      }
      .ws-updates-page .ws-updates-section-head h2{color:#34415F}
      .ws-updates-page .ws-updates-section-head p{color:#8994AD}
      .ws-updates-page .ws-status-name{color:#34415F}
      .ws-updates-page .ws-status-kind{color:#6877C5}
      .ws-updates-page .ws-status-time{color:#8792A9}
      @media(max-width:480px){
        .ws-updates-page .ws-updates-hero{gap:7px;padding:10px 9px 10px 10px;border-radius:16px}
        .ws-updates-page .ws-updates-heading{gap:8px}
        .ws-updates-page .ws-updates-mark{width:36px;height:36px;flex-basis:36px;border-radius:12px}
        .ws-updates-page .ws-updates-title{font-size:20px}
        .ws-updates-page .ws-updates-sub{max-width:174px;font-size:9px}
        .ws-updates-page .ws-updates-share-trigger{min-height:38px;padding:0 9px;font-size:9.5px}
      }
      @media(max-width:360px){
        .ws-updates-page .ws-updates-hero{gap:6px;padding:9px 8px}
        .ws-updates-page .ws-updates-mark{width:33px;height:33px;flex-basis:33px}
        .ws-updates-page .ws-updates-title{font-size:19px}
        .ws-updates-page .ws-updates-sub{max-width:148px;font-size:8.5px}
        .ws-updates-page .ws-updates-share-trigger{padding:0 7px;font-size:9px}
      }


    `}</style>
    <header className="ws-updates-hero">
      <div className="ws-updates-heading"><span className="ws-updates-mark" aria-hidden="true">24</span><div><h1 className="ws-updates-title">Updates</h1><p className="ws-updates-sub">My Day stays visible for 24 hours, then expires automatically.</p></div></div>
      <button type="button" className="ws-updates-share-trigger" onClick={()=>setComposerOpen(true)}><span aria-hidden="true">＋</span> Share update</button>
    </header>
    <section className="ws-status-card ws-my-day-summary" aria-label="My Day summary">
      <div className="ws-my-day-avatar">{profiles[profileId]?.avatar_url ? <img src={profiles[profileId].avatar_url} alt=""/> : <span>{(profiles[profileId]?.display_name || 'M').slice(0,1).toUpperCase()}</span>}</div>
      <div className="ws-my-day-copy"><strong>My Day</strong><span>{ownStatuses.length ? ownStatuses.length+' active update'+(ownStatuses.length===1?'':'s') : 'What’s happening today?'}</span></div>
      <span className="ws-my-day-expiry"><span aria-hidden="true">◷</span> 24h</span>
    </section>
    {composerOpen && <div className="ws-update-composer-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget&&!saving)setComposerOpen(false);}}>
      <section className="ws-update-composer" role="dialog" aria-modal="true" aria-labelledby="ws-update-composer-title">
        <header className="ws-update-composer-head"><div><span className="ws-update-composer-kicker">YOUR MOMENT · 24 HOURS</span><h2 id="ws-update-composer-title">Create an update</h2><p>Share a photo, video or a thought with your people.</p></div><button type="button" className="ws-update-composer-close" onClick={()=>!saving&&setComposerOpen(false)} disabled={saving} aria-label="Close composer">×</button></header>
        <div className="ws-update-composer-body">
          <label className="ws-update-field-label" htmlFor="ws-update-message">What’s happening today?</label>
          <textarea id="ws-update-message" className="ws-status-input ws-update-composer-input" value={draft} onChange={event=>setDraft(event.target.value)} placeholder="Write something worth sharing…" maxLength={700}/>
          <input ref={fileRef} type="file" accept="image/*,video/*" hidden onChange={event=>setFile(event.target.files?.[0]??null)}/>
          <button type="button" className="ws-update-media-picker" onClick={()=>fileRef.current?.click()} disabled={saving}><span className="ws-update-media-icon">＋</span><span><strong>Photo / Video</strong><small>Add a moment from your gallery</small></span><span className="ws-update-media-arrow">›</span></button>
          {file && <div className="ws-update-selected-file"><span className="ws-update-file-icon">{file.type.startsWith('video/')?'▶':'▧'}</span><span><strong>{file.name}</strong><small>{(file.size/1024/1024).toFixed(1)} MB</small></span><button type="button" onClick={()=>{setFile(null);if(fileRef.current)fileRef.current.value='';}} disabled={saving}>Remove</button></div>}
          {saving && file && <div className="ws-update-upload" role="status" aria-live="polite"><div><span>Uploading your media</span><strong>{uploadProgress}%</strong></div><div className="ws-update-upload-track"><i style={{width:uploadProgress+'%'}}/></div></div>}
          {error && <div className="ws-status-error" role="alert">{error}</div>}
        </div>
        <footer className="ws-update-composer-actions"><button type="button" className="ws-update-cancel" onClick={()=>setComposerOpen(false)} disabled={saving}>Cancel</button><button type="button" className="ws-update-publish" disabled={saving||(!draft.trim()&&!file)} onClick={()=>void createStatus()}><span aria-hidden="true">↗</span> {saving?(file?'Uploading '+uploadProgress+'%':'Publishing…'):'Publish update'}</button></footer>
      </section>
    </div>}
    {error && <div className="ws-status-error" role="alert">{error}</div>}
    <section className="ws-updates-recent" aria-label="Recent updates">
      <div className="ws-updates-section-head">
        <div><h2>Recent updates</h2><p>Fresh moments from your people</p></div>
        <span className="ws-updates-people-count">{statusGroups.length} {statusGroups.length===1?'person':'people'}</span>
      </div>
      {loading ? <div className="ws-updates-state is-loading" role="status">Loading recent updates…</div> : !statusGroups.length ? <div className="ws-updates-state ws-updates-empty"><span className="ws-updates-empty-mark" aria-hidden="true">✦</span><strong>No recent updates</strong><p>When you or your contacts share a moment, it will appear here.</p></div> : <div className="ws-status-list" aria-label="Updates by people">
        {statusGroups.map(group => <button key={group.ownerId} type="button" className={`ws-status-row${group.ownerId===profileId?' is-my-day':''}`} onClick={()=>void openStatus(group.latest)} aria-label={`Open ${group.ownerId===profileId?'My Day':displayName(group.ownerId)}, ${group.updates.length} updates`}>
          <span className="ws-status-ring">
            {profiles[group.ownerId]?.avatar_url ? <img src={profiles[group.ownerId].avatar_url || undefined} alt=""/> : <span className="ws-status-avatar-fallback">{(displayName(group.ownerId).slice(0,1)||'W').toUpperCase()}</span>}
          </span>
          <span className="ws-status-row-copy">
            <span className="ws-status-name">{group.ownerId===profileId?'My Day':displayName(group.ownerId)}</span>
            <span className="ws-status-row-meta"><span className="ws-status-kind"><span aria-hidden="true">{group.latest.media_type==='video'?'▶':group.latest.media_type==='image'?'▧':'✎'}</span>{group.latest.media_type==='video'?'Video':group.latest.media_type==='image'?'Photo':'Text'}</span><span className="ws-status-time">{group.updates.length} update{group.updates.length===1?'':'s'} · {timeLabel(group.latest.created_at)}</span></span>
          </span>
          <span className="ws-status-count">{group.updates.length}</span><span className="ws-status-row-arrow" aria-hidden="true">›</span>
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
