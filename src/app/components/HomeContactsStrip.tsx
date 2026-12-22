import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase/client';
import { navigate } from '../navigationHistory';
import { useOnlinePresence } from '../../features/presence/useOnlinePresence';
import { formatLastSeen } from '../../features/presence/presenceTime';

type Contact = { id: string; display_name: string | null; username: string | null; avatar_url: string | null };
type Status = { id: string; profile_id: string; text_content: string | null; media_path: string | null; media_type: 'text' | 'image' | 'video'; created_at: string; expires_at: string };

const STATUS_BUCKET = 'work-social-status-media';
const label = (profile: Contact) => profile.display_name || profile.username || 'Work Social member';

export function HomeContactsStrip({ profileId }: { profileId: string }) {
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
      setError((peopleError ?? updatesError)?.message ?? 'Contacts could not be loaded.');
      setLoading(false);
      return;
    }
    setContacts((people ?? []) as Contact[]);
    setStatuses((updates ?? []) as Status[]);
    setLoading(false);
  }, [profileId]);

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
    const others = contacts.filter(person => person.id !== profileId);
    const onlineContacts = others
      .filter(person => presence[person.id]?.online)
      .sort((a, b) => {
        const aSeen = new Date(presence[a.id]?.lastSeenAt ?? 0).getTime();
        const bSeen = new Date(presence[b.id]?.lastSeenAt ?? 0).getTime();
        return bSeen - aSeen || label(a).localeCompare(label(b));
      });
    const offlineContacts = others
      .filter(person => !presence[person.id]?.online)
      .sort((a, b) => {
        // Among offline friends, show the most recently active first.
        // Missing/hidden last-seen timestamps belong at the end.
        const aValue = presence[a.id]?.lastSeenAt;
        const bValue = presence[b.id]?.lastSeenAt;
        const aSeen = aValue ? new Date(aValue).getTime() : Number.NEGATIVE_INFINITY;
        const bSeen = bValue ? new Date(bValue).getTime() : Number.NEGATIVE_INFINITY;
        return bSeen - aSeen || label(a).localeCompare(label(b));
      });
    const self = contacts.find(person => person.id === profileId);
    return [...onlineContacts, ...(self ? [self] : []), ...offlineContacts];
  }, [contacts, presence, profileId]);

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
    setMediaUrl(nextUrl);
    setActive(row);
    setOpening(false);
    if (row.profile_id !== profileId) {
      const { error: seenError } = await supabase.from('work_social_status_views')
        .upsert({ status_id: row.id, viewer_id: profileId }, { onConflict: 'status_id,viewer_id', ignoreDuplicates: true });
      if (seenError) setError(seenError.message);
    }
  };

  const openUpdate = async (person: Contact) => {
    const updates = statusGroups.get(person.id) ?? [];
    if (!updates.length) { navigate(person.id === profileId ? '/profile' : `/profile/${encodeURIComponent(person.id)}`); return; }
    await openStatus(updates[0], updates);
  };

  const navigateUpdate = async (direction: -1 | 1) => {
    const nextIndex = activeIndex + direction;
    const next = activeSequence[nextIndex];
    if (next) await openStatus(next, activeSequence);
  };

  const closeViewer = () => { setActive(null); setMediaUrl(''); setActiveSequence([]); setActiveIndex(0); };
  const activeOwner = active ? contacts.find(person => person.id === active.profile_id) : null;

  useEffect(() => {
    if (!active) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') closeViewer(); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [active]);

  return <section className="ws-home-contacts" aria-label="Your contacts and 24-hour updates">
    {loading ? <div className="ws-home-contacts-loading" role="status">Loading contacts…</div> : error ? <p className="ws-home-contacts-error" role="alert">{error}</p> : people.length === 0 ? <div className="ws-home-contacts-empty">Your friends will appear here when you connect.</div> : <div className="ws-home-contacts-track" aria-label="Scrollable contacts">
      {people.map(person => {
        const own = person.id === profileId;
        const hasUpdate = (statusGroups.get(person.id)?.length ?? 0) > 0;
        const online = !!presence[person.id]?.online;
        const avatarUrl = statusAvatarUrls[person.id] || person.avatar_url;
        return <div key={person.id} className={`ws-home-contact-item ${own ? 'is-own' : ''}`}>
          <button type="button" className="ws-home-contact" onClick={() => void openUpdate(person)} aria-label={hasUpdate ? `View ${own ? 'your' : label(person)} 24-hour update` : `Open ${own ? 'your profile' : label(person)} profile`} disabled={opening}>
            <span className={`ws-home-contact-avatar-wrap ${hasUpdate ? 'has-update' : ''} ${online ? 'is-online' : ''}`}>
              {avatarUrl ? <img src={avatarUrl} alt="" loading="lazy"/> : <span className="ws-home-contact-fallback">{label(person).slice(0, 1).toUpperCase()}</span>}
              {online && !own && <i aria-label="Online"/>}
            </span>
          </button>
          {own && <button type="button" className="ws-home-contact-add" onClick={() => navigate('/updates')} aria-label="Share a 24-hour update" title="Share a 24-hour update"><span className="ws-home-contact-add-mark" aria-hidden="true">＋</span></button>}
        </div>;
      })}
    </div>}
    {active && <div className="ws-home-update-viewer" role="dialog" aria-modal="true" aria-label="Full-screen 24-hour update" onClick={closeViewer}>
      <div className="ws-home-update-viewer-card" onClick={event => event.stopPropagation()}>
        <div className="ws-home-update-progress">{activeSequence.map((item,index)=><span key={item.id} className={index<=activeIndex?'done':''}/>)}</div>
        <div className="ws-home-update-viewer-top">
          <div className="ws-home-update-owner">
            {activeOwner?.avatar_url ? <img src={activeOwner.avatar_url} alt=""/> : <span>{activeOwner ? label(activeOwner).slice(0,1).toUpperCase() : 'W'}</span>}
            <div><strong>{active.profile_id === profileId ? 'Your update' : activeOwner ? label(activeOwner) : 'Contact update'}</strong><small>{new Date(active.created_at).toLocaleString()} · {activeIndex+1}/{activeSequence.length}</small></div>
          </div>
          <button type="button" onClick={closeViewer} aria-label="Close update viewer">×</button>
        </div>
        <div className="ws-home-update-stage">
          {active.media_type === 'video' && mediaUrl ? <video key={active.id} className="ws-home-update-media" src={mediaUrl} controls playsInline autoPlay/> : active.media_type === 'image' && mediaUrl ? <><img className="ws-home-update-backdrop" src={mediaUrl} alt="" aria-hidden="true"/><img className="ws-home-update-media" src={mediaUrl} alt="24-hour update"/></> : <div className="ws-home-update-text-only">{active.text_content}</div>}
          {active.text_content && active.media_type !== 'text' && <p className="ws-home-update-copy">{active.text_content}</p>}
          <button type="button" className="ws-home-update-nav prev" aria-label="Previous update" disabled={activeIndex===0} onClick={()=>void navigateUpdate(-1)}/>
          <button type="button" className="ws-home-update-nav next" aria-label="Next update" disabled={activeIndex>=activeSequence.length-1} onClick={()=>void navigateUpdate(1)}/>
        </div>
        <div className="ws-home-update-footer">
          <span>Disappears after 24 hours</span>
          <div><button type="button" disabled={activeIndex===0} onClick={()=>void navigateUpdate(-1)}>Previous</button><button type="button" disabled={activeIndex>=activeSequence.length-1} onClick={()=>void navigateUpdate(1)}>Next</button></div>
        </div>
      </div>
    </div>}
  </section>;
}
