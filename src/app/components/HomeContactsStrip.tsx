import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase/client';
import { navigate } from '../navigationHistory';
import { useOnlinePresence } from '../../features/presence/useOnlinePresence';
import { formatLastSeen } from '../../features/presence/presenceTime';
import { useLanguage } from '../../i18n/LanguageProvider';

type Contact = { id: string; display_name: string | null; username: string | null; avatar_url: string | null };
type Status = { id: string; profile_id: string; text_content: string | null; media_path: string | null; media_type: 'text' | 'image' | 'video'; created_at: string; expires_at: string };

const STATUS_BUCKET = 'work-social-status-media';
const label = (profile: Contact) => profile.display_name || profile.username || 'Work Social member';

export function HomeContactsStrip({ profileId }: { profileId: string }) {
  const { t } = useLanguage();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [statusAvatarUrls, setStatusAvatarUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [active, setActive] = useState<Status | null>(null);
  const [activeSequence, setActiveSequence] = useState<Status[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [mediaUrl, setMediaUrl] = useState('');
  const [opening, setOpening] = useState(false);
  const [viewedStatusIds, setViewedStatusIds] = useState<Set<string>>(new Set());
  const [activeViewers, setActiveViewers] = useState<Array<{viewer_id:string;viewed_at:string;name:string;avatar_url:string|null}>>([]);
  const [viewersOpen, setViewersOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [interactionBusy, setInteractionBusy] = useState(false);
  const [interactionNotice, setInteractionNotice] = useState('');
  const viewerCardRef = useRef<HTMLDivElement>(null);
  const statusVideoRef = useRef<HTMLVideoElement>(null);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [videoMuted, setVideoMuted] = useState(true);
  const [videoCurrentTime, setVideoCurrentTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
  const [viewerFullscreen, setViewerFullscreen] = useState(false);
  const [imageProgress, setImageProgress] = useState(0);



  const load = useCallback(async () => {
    setError('');
    const { data: friendships, error: friendsError } = await supabase
      .from('friends')
      .select('profile_a_id,profile_b_id')
      .or(`profile_a_id.eq.${profileId},profile_b_id.eq.${profileId}`);
    if (friendsError) { setError(friendsError.message); setLoading(false); return; }
    const friendIds = [...new Set((friendships ?? []).map((row: any) => row.profile_a_id === profileId ? row.profile_b_id : row.profile_a_id))];
    const ids = [profileId, ...friendIds];
    const [{ data: people, error: peopleError }, { data: updates, error: updatesError }] = await Promise.all([
      supabase.from('profiles').select('id,display_name,username,avatar_url').in('id', ids),
      supabase.from('work_social_statuses').select('id,profile_id,text_content,media_path,media_type,created_at,expires_at').in('profile_id', ids).gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(250),
    ]);
    if (peopleError || updatesError) {
      setError((peopleError ?? updatesError)?.message ?? t('contactsCouldNotLoad'));
      setLoading(false);
      return;
    }
    const activeUpdates = (updates ?? []) as Status[];
    const activeStatusIds = activeUpdates.map(status => status.id);
    const { data: seenRows, error: seenError } = activeStatusIds.length
      ? await supabase.from('work_social_status_views').select('status_id').eq('viewer_id', profileId).in('status_id', activeStatusIds)
      : { data: [], error: null };
    if (seenError) { setError(seenError.message); setLoading(false); return; }
    setContacts((people ?? []) as Contact[]);
    setStatuses(activeUpdates);
    setViewedStatusIds(new Set((seenRows ?? []).map((row:any) => row.status_id)));
    setLoading(false);
  }, [profileId, t]);

  useEffect(() => {
    void load();
    const channel = supabase.channel(`home-contacts-updates:${profileId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'work_social_statuses' }, () => void load())
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [load, profileId]);

  const presence = useOnlinePresence(profileId, contacts.filter(person => person.id !== profileId).map(person => person.id));
  const statusGroups = useMemo(() => {
    const map = new Map<string, Status[]>();
    statuses.forEach(status => map.set(status.profile_id, [...(map.get(status.profile_id) ?? []), status]));
    return map;
  }, [statuses]);
  useEffect(() => {
    let cancelled = false;
    const entries = [...statusGroups.entries()].flatMap(([ownerId, updates]) => {
      const latestImage = updates.find(status => status.media_type === 'image' && status.media_path);
      return latestImage ? [{ ownerId, status: latestImage }] : [];
    });
    void Promise.all(entries.map(async ({ ownerId, status }) => {
      const remainingSeconds = Math.floor((new Date(status.expires_at).getTime() - Date.now()) / 1000) - 10;
      if (remainingSeconds <= 0) return null;
      const { data, error: signedError } = await supabase.storage.from(STATUS_BUCKET).createSignedUrl(status.media_path!, remainingSeconds);
      if (signedError || !data?.signedUrl) return null;
      return [ownerId, data.signedUrl] as const;
    })).then(results => {
      if (cancelled) return;
      setStatusAvatarUrls(Object.fromEntries(results.filter((entry): entry is readonly [string, string] => !!entry)));
    });
    return () => { cancelled = true; };
  }, [statusGroups]);

  useEffect(() => {
    if (!statuses.length) return;
    const nextExpiry = Math.min(...statuses.map(status => new Date(status.expires_at).getTime()));
    const timer = window.setTimeout(() => { void load(); }, Math.max(0, nextExpiry - Date.now() + 50));
    return () => window.clearTimeout(timer);
  }, [statuses, load]);

  const people = useMemo(() => {
    const self = contacts.find(person => person.id === profileId);
    const others = contacts.filter(person => person.id !== profileId);
    others.sort((a,b) => {
      const aStatuses = statusGroups.get(a.id) ?? [];
      const bStatuses = statusGroups.get(b.id) ?? [];
      const aUnseen = aStatuses.some(status => !viewedStatusIds.has(status.id)) ? 0 : 1;
      const bUnseen = bStatuses.some(status => !viewedStatusIds.has(status.id)) ? 0 : 1;
      if (aUnseen !== bUnseen) return aUnseen - bUnseen;
      const aOnline = presence[a.id]?.online ? 1 : 0;
      const bOnline = presence[b.id]?.online ? 1 : 0;
      if (aOnline !== bOnline) return bOnline - aOnline;
      const aSeenValue = presence[a.id]?.lastSeenAt;
      const bSeenValue = presence[b.id]?.lastSeenAt;
      const aSeen = aSeenValue ? new Date(aSeenValue).getTime() : Number.NEGATIVE_INFINITY;
      const bSeen = bSeenValue ? new Date(bSeenValue).getTime() : Number.NEGATIVE_INFINITY;
      return bSeen - aSeen || label(a).localeCompare(label(b));
    });
    return [...(self ? [self] : []), ...others];
  }, [contacts, presence, profileId, statusGroups, viewedStatusIds]);

  const viewerQueue = useMemo(() => people.flatMap(person => {
    const group = [...(statusGroups.get(person.id) ?? [])];
    group.sort((a,b) => {
      const aSeen = viewedStatusIds.has(a.id) ? 1 : 0;
      const bSeen = viewedStatusIds.has(b.id) ? 1 : 0;
      return aSeen - bSeen || new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    });
    return group;
  }), [people, statusGroups, viewedStatusIds]);

  const openStatus = async (row: Status, sequence: Status[]) => {
    setOpening(true);
    setError('');
    let nextUrl = '';
    if (row.media_path) {
      const seconds = Math.floor((new Date(row.expires_at).getTime() - Date.now()) / 1000) - 10;
      if (seconds <= 0) { await load(); setOpening(false); return; }
      const { data, error: signedError } = await supabase.storage.from(STATUS_BUCKET).createSignedUrl(row.media_path, seconds);
      if (signedError || !data?.signedUrl) { setError(signedError?.message ?? 'Update media could not be opened.'); setOpening(false); return; }
      nextUrl = data.signedUrl;
    }
    setActiveSequence(sequence);
    setActiveIndex(Math.max(0, sequence.findIndex(item => item.id === row.id)));
    setViewersOpen(false);
    setInteractionNotice('');
    setMediaUrl(nextUrl);
    setActive(row);
    setOpening(false);
    if (row.profile_id !== profileId) {
      const { error: seenError } = await supabase.from('work_social_status_views')
        .upsert({ status_id: row.id, viewer_id: profileId }, { onConflict: 'status_id,viewer_id', ignoreDuplicates: true });
      if (seenError) setError(seenError.message);
      else setViewedStatusIds(current => new Set(current).add(row.id));
    }
  };

  const openUpdate = async (person: Contact) => {
    const updates = viewerQueue.filter(status => status.profile_id === person.id);
    if (!updates.length) { navigate(person.id === profileId ? '/profile' : `/profile/${encodeURIComponent(person.id)}`); return; }
    const first = updates.find(status => !viewedStatusIds.has(status.id)) ?? updates[0];
    const startIndex = viewerQueue.findIndex(status => status.id === first.id);
    await openStatus(viewerQueue[startIndex], viewerQueue);
  };

  const navigateUpdate = async (direction: -1 | 1) => {
    const nextIndex = activeIndex + direction;
    const next = activeSequence[nextIndex];
    if (next) await openStatus(next, activeSequence);
    else if (direction === 1) closeViewer();
  };

  useEffect(() => {
    setImageProgress(0);
    if (!active || active.media_type === 'video') return;
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      const progress = Math.min(100, ((Date.now() - startedAt) / 5000) * 100);
      setImageProgress(progress);
      if (progress >= 100) {
        window.clearInterval(timer);
        void navigateUpdate(1);
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [active?.id]);

  const closeViewer = () => { setActive(null); setMediaUrl(''); setActiveSequence([]); setActiveIndex(0); setViewersOpen(false); setReplyText(''); setInteractionNotice(''); };
  const activeOwner = active ? contacts.find(person => person.id === active.profile_id) : null;
  useEffect(() => {
    setVideoPlaying(false); setVideoMuted(true); setVideoCurrentTime(0); setVideoDuration(0);
    const syncFullscreen = () => setViewerFullscreen(document.fullscreenElement === viewerCardRef.current);
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, [active?.id]);

  const toggleStatusVideo = async () => {
    const video = statusVideoRef.current;
    if (!video) return;
    if (video.paused) {
      try { await video.play(); } catch { setError(t('videoPlaybackError')); }
    } else video.pause();
  };

  const toggleStatusFullscreen = async () => {
    const viewer = viewerCardRef.current;
    if (!viewer) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (viewer.requestFullscreen) await viewer.requestFullscreen();
    } catch { setError(t('fullscreenUnsupported')); }
  };

  const formatStatusTime = (seconds:number) => {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const value = Math.floor(seconds);
    return `${Math.floor(value / 60)}:${String(value % 60).padStart(2,'0')}`;
  };


  useEffect(() => {
    if (!active || active.profile_id !== profileId) { setActiveViewers([]); return; }
    let current = true;
    const refreshViewers = async () => {
      const { data, error: viewsError } = await supabase.from('work_social_status_views')
        .select('viewer_id,viewed_at').eq('status_id', active.id).order('viewed_at', { ascending: false });
      if (!current) return;
      if (viewsError) { setError(viewsError.message); return; }
      const rows = (data ?? []) as Array<{viewer_id:string;viewed_at:string}>;
      const ids = [...new Set(rows.map(row => row.viewer_id))];
      const { data: viewerProfiles, error: profilesError } = ids.length
        ? await supabase.from('profiles').select('id,display_name,username,avatar_url').in('id', ids)
        : { data: [], error: null };
      if (!current) return;
      if (profilesError) { setError(profilesError.message); return; }
      const byId = new Map((viewerProfiles ?? []).map((person:any) => [person.id, person]));
      setActiveViewers(rows.map(row => {
        const person:any = byId.get(row.viewer_id);
        return { ...row, name: person?.display_name || person?.username || 'Work Social member', avatar_url: person?.avatar_url ?? null };
      }));
    };
    void refreshViewers();
    const channel = supabase.channel(`status-view-count:${active.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'work_social_status_views', filter: `status_id=eq.${active.id}` }, () => void refreshViewers())
      .subscribe();
    return () => { current = false; void supabase.removeChannel(channel); };
  }, [active?.id, active?.profile_id, profileId]);

  const sendStatusReaction = async (emoji: string) => {
    if (!active || active.profile_id === profileId || interactionBusy) return;
    setInteractionBusy(true); setInteractionNotice(''); setError('');
    try {
      const { data, error: reactionError } = await supabase.rpc('react_to_work_social_status', { p_status_id: active.id, p_reaction: emoji });
      if (reactionError) setError(reactionError.message);
      else setInteractionNotice(data ? t('reactionSentToInbox') : t('reactionRemoved'));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Reaction could not be sent.');
    } finally {
      setInteractionBusy(false);
    }
  };

  const sendStatusReply = async () => {
    const content = replyText.trim();
    if (!active || active.profile_id === profileId || !content || interactionBusy) return;
    setInteractionBusy(true); setInteractionNotice(''); setError('');
    try {
      const { error: replyError } = await supabase.rpc('reply_to_work_social_status', { p_status_id: active.id, p_content: content });
      if (replyError) setError(replyError.message);
      else { setReplyText(''); setInteractionNotice(t('replySentToInbox')); }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Reply could not be sent.');
    } finally {
      setInteractionBusy(false);
    }
  };


  useEffect(() => {
    if (!active) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') closeViewer(); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [active]);

  return <section className="ws-home-contacts" aria-label={t('contactsAndUpdates')}>
    {loading ? <div className="ws-home-contacts-loading" role="status">{t('loadingContacts')}</div> : error ? <p className="ws-home-contacts-error" role="alert">{error}</p> : people.length === 0 ? <div className="ws-home-contacts-empty">{t('friendsAppearHere')}</div> : <div className="ws-home-contacts-track" aria-label={t('scrollableContacts')}>
      {people.map(person => {
        const own = person.id === profileId;
        const hasUpdate = (statusGroups.get(person.id)?.length ?? 0) > 0;
        const online = !!presence[person.id]?.online;
        const avatarUrl = statusAvatarUrls[person.id] || person.avatar_url;
        return <div key={person.id} className={`ws-home-contact-item ${own ? 'is-own' : ''}`}>
          <button type="button" className="ws-home-contact" onClick={() => void openUpdate(person)} aria-label={own ? (hasUpdate ? t('viewYourUpdate') : t('openYourProfile')) : (hasUpdate ? t('viewUpdate') : t('openProfile'))} disabled={opening}>
            <span className={`ws-home-contact-avatar-wrap ${hasUpdate ? 'has-update' : ''} ${online ? 'is-online' : ''}`}>
              {avatarUrl ? <img src={avatarUrl} alt="" loading="lazy"/> : <span className="ws-home-contact-fallback">{label(person).slice(0, 1).toUpperCase()}</span>}
              {online && !own && <i aria-label={t('online')}/>}
            </span>
          </button>
          {own && <button type="button" className="ws-home-contact-add" onClick={() => navigate('/updates')} aria-label={t('share24HourUpdate')} title={t('share24HourUpdate')}><span className="ws-home-contact-add-mark" aria-hidden="true">＋</span></button>}
        </div>;
      })}
    </div>}
    {active && <div className="ws-home-update-viewer" role="dialog" aria-modal="true" aria-label={t('fullScreenUpdate')} onClick={closeViewer}>
      <div className="ws-home-update-viewer-card" ref={viewerCardRef} onClick={event => event.stopPropagation()}>
        <div className="ws-home-update-progress" aria-label={t('updateProgress')}>{activeSequence.map((item,index)=><span key={item.id} className={index<activeIndex?'done':index===activeIndex?'active':''}><i style={{width:index===activeIndex?(active.media_type==='video'?(videoDuration>0?String(Math.min(100,(videoCurrentTime/videoDuration)*100))+'%':'0%'):String(imageProgress)+'%'):undefined}}/></span>)}</div>
        <div className="ws-home-update-viewer-top">
          <div className="ws-home-update-owner">
            {activeOwner?.avatar_url ? <img src={activeOwner.avatar_url} alt=""/> : <span>{activeOwner ? label(activeOwner).slice(0,1).toUpperCase() : 'W'}</span>}
            <div><strong>{active.profile_id === profileId ? t('yourUpdate') : activeOwner ? label(activeOwner) : t('contactUpdate')}</strong><small>{new Date(active.created_at).toLocaleString()} · {activeIndex+1}/{activeSequence.length}</small></div>
          </div>
          <button type="button" onClick={closeViewer} aria-label={t('closeUpdateViewer')}>×</button>
        </div>
        <div className="ws-home-update-stage">
          {active.media_type === 'video' && mediaUrl ? <><video key={active.id} ref={statusVideoRef} className="ws-home-update-video" src={mediaUrl} playsInline autoPlay muted={videoMuted} onLoadedMetadata={event=>setVideoDuration(event.currentTarget.duration || 0)} onTimeUpdate={event=>setVideoCurrentTime(event.currentTarget.currentTime)} onPlay={()=>setVideoPlaying(true)} onPause={()=>setVideoPlaying(false)} onEnded={()=>{setVideoPlaying(false);void navigateUpdate(1);}} onClick={()=>void toggleStatusVideo()}/>{!videoPlaying && <button type="button" className="ws-home-video-center" onClick={()=>void toggleStatusVideo()} aria-label={t('playVideo')}>▶</button>}<div className="ws-home-video-controls" aria-label={t('videoControls')}><button type="button" className="ws-home-video-play-toggle" onClick={()=>void toggleStatusVideo()} aria-label={videoPlaying?'Pause video':'Play video'}><span aria-hidden="true">{videoPlaying?'Ⅱ':'▶'}</span></button><span className="ws-home-video-time">{formatStatusTime(videoCurrentTime)}</span><input type="range" min="0" max={Math.max(videoDuration,0.1)} step="0.1" value={Math.min(videoCurrentTime,videoDuration || 0)} aria-label={t('seekVideo')} onChange={event=>{const next=Number(event.target.value);if(statusVideoRef.current){statusVideoRef.current.currentTime=next;setVideoCurrentTime(next);}}}/><span className="ws-home-video-time">{formatStatusTime(videoDuration)}</span><button type="button" className="ws-home-video-utility" onClick={()=>setVideoMuted(value=>!value)} aria-label={videoMuted?t('unmuteVideo'):t('muteVideo')}><span aria-hidden="true">{videoMuted?'◖':'◖))'}</span></button><button type="button" className="ws-home-video-utility" onClick={()=>void toggleStatusFullscreen()} aria-label={viewerFullscreen?t('exitFullscreen'):t('enterFullscreen')}><span aria-hidden="true">{viewerFullscreen?'⤢':'⛶'}</span></button></div></> : active.media_type === 'image' && mediaUrl ? <><img className="ws-home-update-backdrop" src={mediaUrl} alt="" aria-hidden="true"/><img className="ws-home-update-media" src={mediaUrl} alt="24-hour update"/></> : <div className="ws-home-update-text-only">{active.text_content}</div>}
          {active.text_content && active.media_type !== 'text' && <p className="ws-home-update-copy">{active.text_content}</p>}
          
        </div>
        <div className="ws-home-update-footer">
          <span className="ws-home-update-expiry">{t('disappearsAfter24Hours')}</span>
          <div className="ws-home-update-navigation"><button type="button" className="ws-home-update-previous" disabled={activeIndex===0} onClick={()=>void navigateUpdate(-1)} aria-label="Previous update"><span aria-hidden="true">‹</span>{t('previous')}</button><button type="button" className="ws-home-update-next" disabled={activeIndex>=activeSequence.length-1} onClick={()=>void navigateUpdate(1)} aria-label="Next update">{t('next')} <span aria-hidden="true">›</span></button></div>
        </div>
        {active.profile_id === profileId ? <div className="ws-home-status-owner-tools">
          <button type="button" onClick={()=>setViewersOpen(value=>!value)} aria-expanded={viewersOpen}>◉ {activeViewers.length} {t('views')}</button>
          {viewersOpen && <div className="ws-home-status-viewers">{activeViewers.length ? activeViewers.map(viewer=><div key={viewer.viewer_id}>{viewer.avatar_url ? <img src={viewer.avatar_url} alt=""/> : <span>{viewer.name.slice(0,1).toUpperCase()}</span>}<strong>{viewer.name}</strong><small>{new Date(viewer.viewed_at).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}</small></div>) : <p>{t('noViewsYet')}</p>}</div>}
        </div> : <div className={`ws-home-status-interactions ${active.media_type === 'video' ? 'is-video' : ''}`}>
          <div className="ws-home-status-reactions">{['❤️','😂','👍','🔥','😮'].map(emoji=><button type="button" key={emoji} disabled={interactionBusy} onClick={()=>void sendStatusReaction(emoji)} aria-label={'React '+emoji}>{emoji}</button>)}</div>
          <form onSubmit={event=>{event.preventDefault();void sendStatusReply()}}><input value={replyText} onChange={event=>setReplyText(event.target.value)} maxLength={4000} placeholder={t('replyToUpdate')} aria-label="Reply to update"/><button type="submit" disabled={interactionBusy||!replyText.trim()}>{t('send')}</button></form>
          {interactionNotice && <small role="status">{interactionNotice}</small>}{error && active && <small role="alert">{error}</small>}
        </div>}

      </div>
    </div>}
  </section>;
}
