import { WorkSocialPremiumLoader } from '../components/WorkSocialPremiumLoader';
import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase/client';
import { navigate } from '../Router';
import { useOnlinePresence } from '../../features/presence/useOnlinePresence';
import { OnlineStatusLabel } from '../../features/presence/OnlineStatusLabel';
import { useLanguage } from '../../i18n/LanguageProvider';

const styles = {
  page: { width: '100%', maxWidth: 920, margin: '0 auto', padding: '16px 16px 88px', boxSizing: 'border-box', color: '#111827', background: '#F8FAFC' } as React.CSSProperties,
  hero: { position: 'relative', overflow: 'hidden', borderRadius: 22, padding: '20px', marginBottom: 14, background: 'radial-gradient(circle at 92% 0%, rgba(216,180,254,.48), transparent 34%), radial-gradient(circle at 4% 100%, rgba(191,219,254,.58), transparent 42%), linear-gradient(135deg, #FFFFFF 0%, #F5F3FF 52%, #EFF6FF 100%)', border: '1px solid #E6E7F5', boxShadow: '0 12px 30px rgba(79,70,229,.075), inset 0 1px 0 #FFFFFF' } as React.CSSProperties,
  glow: { position: 'absolute', width: 180, height: 180, borderRadius: '50%', right: -86, top: -112, background: 'radial-gradient(circle, rgba(196,181,253,.42), rgba(147,197,253,.16) 48%, transparent 72%)', pointerEvents: 'none' } as React.CSSProperties,
  title: { margin: 0, fontSize: 25, lineHeight: 1.18, fontWeight: 800, letterSpacing: '-.035em', color: '#172554' } as React.CSSProperties,
  subtitle: { margin: '7px 0 0', color: '#64748B', fontSize: 13, lineHeight: 1.55, maxWidth: 560 } as React.CSSProperties,
  searchWrap: { display: 'flex', alignItems: 'center', gap: 10, minHeight: 56, boxSizing: 'border-box', marginTop: 10, padding: '6px 8px 6px 11px', borderRadius: 17, background: 'linear-gradient(115deg,#FFFFFF 0%,#F7F4FF 54%,#EFF6FF 100%)', border: '1px solid #D8DDFB', boxShadow: '0 7px 18px rgba(79,70,229,.09), inset 0 1px 0 #FFFFFF', transition: 'border-color .18s ease, box-shadow .18s ease, transform .18s ease' } as React.CSSProperties,
  search: { flex: 1, minWidth: 0, height: 40, border: 0, outline: 0, background: 'transparent', color: '#172554', fontSize: 14, fontWeight: 600, letterSpacing: '.005em' } as React.CSSProperties,
  section: { marginTop: 11, padding: 11, borderRadius: 18, background: 'linear-gradient(145deg,#F4F1FF 0%,#F0F6FF 55%,#F1FAFF 100%)', color: '#111827', border: '1px solid #E4E4F7', boxShadow: '0 6px 18px rgba(79,70,229,.055)' } as React.CSSProperties,
  sectionTitle: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, margin: '0 0 9px', fontSize: 14, fontWeight: 800, color: '#312E81' } as React.CSSProperties,
  row: { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', alignItems: 'center', gap: 9, padding: '8px 9px', marginTop: 7, borderRadius: 14, background: 'linear-gradient(120deg,#F1EDFF 0%,#EEF5FF 58%,#EAF9FC 100%)', border: '1px solid #DDDFF8', boxShadow: '0 2px 8px rgba(79,70,229,.045)', transition: 'transform .16s ease, border-color .16s ease, box-shadow .16s ease' } as React.CSSProperties,
  identity: { display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 } as React.CSSProperties,
  avatar: { width: 42, height: 42, borderRadius: '50%', objectFit: 'cover', flexShrink: 0, border: '2px solid #FFFFFF', outline: '2px solid #C4B5FD', boxShadow: '0 2px 8px rgba(79,70,229,.12)' } as React.CSSProperties,
  avatarFallback: { width: 42, height: 42, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'linear-gradient(135deg,#DDD6FE,#BFDBFE)', color: '#4338CA', flexShrink: 0, fontSize: 17, border: '2px solid #FFFFFF', boxShadow: '0 2px 8px rgba(79,70,229,.12)' } as React.CSSProperties,
  nameButton: { flex: 1, minWidth: 0, border: 0, background: 'transparent', textAlign: 'left', padding: 0, cursor: 'pointer', color: '#111827', fontSize: 14 } as React.CSSProperties,
  buttonBase: { minHeight: 40, border: '1px solid transparent', borderRadius: 11, padding: '0 12px', fontSize: 11, fontWeight: 800, letterSpacing: '.005em', cursor: 'pointer', whiteSpace: 'nowrap', transition: 'transform .16s ease, box-shadow .16s ease, background .16s ease', touchAction: 'manipulation' } as React.CSSProperties,
  actions: { display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 7, flexWrap: 'wrap' } as React.CSSProperties,
  follow: { background: 'linear-gradient(135deg,#C4B5FD 0%,#A5B4FC 100%)', color: '#312E81', borderColor: '#A5A1F5', boxShadow: '0 4px 10px rgba(99,102,241,.18), inset 0 1px 0 rgba(255,255,255,.5)' } as React.CSSProperties,
  add: { background: 'linear-gradient(135deg,#3B82F6 0%,#6366F1 52%,#8B5CF6 100%)', color: '#FFFFFF', borderColor: '#6366F1', boxShadow: '0 5px 12px rgba(79,70,229,.23), inset 0 1px 0 rgba(255,255,255,.24)' } as React.CSSProperties,
  pending: { background: 'linear-gradient(135deg,#E2E8F0,#CBD5E1)', color: '#334155', borderColor: '#CBD5E1', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.65)' } as React.CSSProperties,
  friend: { background: 'linear-gradient(135deg,#A7F3D0,#6EE7B7)', color: '#065F46', borderColor: '#6EE7B7', boxShadow: '0 3px 9px rgba(16,185,129,.14)' } as React.CSSProperties,
  accept: { background: 'linear-gradient(135deg,#34D399,#059669)', color: '#FFFFFF', borderColor: '#059669', boxShadow: '0 4px 10px rgba(5,150,105,.2)' } as React.CSSProperties,
  reject: { background: 'linear-gradient(135deg,#FDA4AF,#FB7185)', color: '#881337', borderColor: '#FB7185', boxShadow: '0 3px 9px rgba(244,63,94,.13)' } as React.CSSProperties,
  alert: { margin: '12px 0 0', padding: '11px 13px', borderRadius: 13, background: '#FFF1F2', color: '#9F1239', border: '1px solid #FECDD3', fontSize: 13 } as React.CSSProperties,
  empty: { padding: '28px 12px', textAlign: 'center', color: '#64748B', borderRadius: 15, background: 'linear-gradient(135deg,#F8FAFF,#FDFBFF)' } as React.CSSProperties,
} satisfies Record<string, React.CSSProperties>;

export function FriendsPage() {
  const { t } = useLanguage();
  const [me, setMe] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [friendIds, setFriendIds] = useState<Set<string>>(new Set());
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());
  const [pendingRequestIds, setPendingRequestIds] = useState<Record<string, string>>({});
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const resultsSectionRef = useRef<HTMLElement | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const [visibleViewportHeight, setVisibleViewportHeight] = useState(0);
  const [resultsAvailableHeight, setResultsAvailableHeight] = useState<number | null>(null);


  const load = async () => {
    setLoading(true); setError(null);
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError) { setError(authError.message); setLoading(false); return; }
    const userId = auth.user?.id ?? null; setMe(userId);
    if (!userId) { setLoading(false); return; }
    const [{ data: people, error: peopleError }, { data: incoming, error: incomingError }, { data: outgoing, error: outgoingError }, { data: friendships, error: friendsError }, { data: follows, error: followsError }] = await Promise.all([
      supabase.from('profiles').select('id, display_name, avatar_url').neq('id', userId).order('display_name', { ascending: true }),
      supabase.from('friend_requests').select('id, sender_id, status').eq('receiver_id', userId).eq('status', 'pending').order('created_at', { ascending: false }),
      supabase.from('friend_requests').select('id, receiver_id').eq('sender_id', userId).eq('status', 'pending'),
      supabase.from('friends').select('profile_a_id, profile_b_id').or(`profile_a_id.eq.${userId},profile_b_id.eq.${userId}`),
      supabase.from('follows').select('following_id').eq('follower_id', userId),
    ]);
    const firstError = peopleError ?? incomingError ?? outgoingError ?? friendsError ?? followsError;
    if (firstError) { setError(firstError.message); setLoading(false); return; }
    const requestMap: Record<string, string> = {};
    (outgoing ?? []).forEach((r: any) => { requestMap[r.receiver_id] = r.id; });
    setProfiles(people ?? []); setRequests(incoming ?? []); setPendingRequestIds(requestMap); setPendingIds(new Set(Object.keys(requestMap)));
    setFriendIds(new Set((friendships ?? []).map((f: any) => f.profile_a_id === userId ? f.profile_b_id : f.profile_a_id)));
    setFollowingIds(new Set((follows ?? []).map((f: any) => f.following_id)));
    setLoading(false);
  };
  useEffect(() => { void load(); }, []);
  useEffect(() => {
    const viewport = window.visualViewport;
    const updateViewport = () => {
      const height = viewport?.height ?? window.innerHeight;
      setVisibleViewportHeight(height);
    };
    updateViewport();
    viewport?.addEventListener('resize', updateViewport);
    viewport?.addEventListener('scroll', updateViewport);
    window.addEventListener('resize', updateViewport);
    return () => {
      viewport?.removeEventListener('resize', updateViewport);
      viewport?.removeEventListener('scroll', updateViewport);
      window.removeEventListener('resize', updateViewport);
    };
  }, []);

  useEffect(() => {
    if (!searchFocused || !visibleViewportHeight) {
      setResultsAvailableHeight(null);
      return;
    }
    const section = resultsSectionRef.current;
    if (!section) return;
    const top = section.getBoundingClientRect().top;
    setResultsAvailableHeight(Math.max(112, Math.floor(visibleViewportHeight - Math.max(0, top) - 12)));
  }, [searchFocused, visibleViewportHeight, profiles.length, search, requests.length]);

  const presence = useOnlinePresence(me, profiles.map((profile) => profile.id));
  const filtered = useMemo(() => { const q = search.trim().toLowerCase(); return q ? profiles.filter((p) => `${p.display_name ?? ''}`.toLowerCase().includes(q)) : profiles; }, [profiles, search]);
  const sendRequest = async (receiverId: string) => { if (!me || friendIds.has(receiverId) || pendingIds.has(receiverId)) return; const { data, error: e } = await supabase.from('friend_requests').insert({ sender_id: me, receiver_id: receiverId, status: 'pending' }).select('id').single(); if (e) return setError(e.message); setPendingIds((s) => new Set(s).add(receiverId)); setPendingRequestIds((m) => ({ ...m, [receiverId]: data.id })); };
  const cancelRequest = async (receiverId: string) => { if (!me) return; const requestId = pendingRequestIds[receiverId]; if (!requestId) return; const { error: e } = await supabase.from('friend_requests').delete().eq('id', requestId).eq('sender_id', me).eq('receiver_id', receiverId).eq('status', 'pending'); if (e) return setError(e.message); setPendingIds((s) => { const next = new Set(s); next.delete(receiverId); return next; }); setPendingRequestIds((m) => { const next = { ...m }; delete next[receiverId]; return next; }); };
  const respond = async (request: any, status: 'accepted' | 'rejected') => { if (!me) return; const { error: e } = await supabase.from('friend_requests').update({ status }).eq('id', request.id).eq('receiver_id', me); if (e) return setError(e.message); setRequests((current) => current.filter((r) => r.id !== request.id)); if (status === 'accepted') { const [a, b] = [me, request.sender_id].sort(); const { error: friendError } = await supabase.from('friends').insert({ profile_a_id: a, profile_b_id: b }); if (friendError) setError(friendError.message); else setFriendIds((s) => new Set(s).add(request.sender_id)); } };
  const toggleFollow = async (targetId: string) => { if (!me) return; const isFollowing = followingIds.has(targetId); const result = isFollowing ? await supabase.from('follows').delete().eq('follower_id', me).eq('following_id', targetId) : await supabase.from('follows').insert({ follower_id: me, following_id: targetId }); if (result.error) return setError(result.error.message); setFollowingIds((current) => { const next = new Set(current); if (isFollowing) next.delete(targetId); else next.add(targetId); return next; }); };

  return (
    <main style={{ minWidth: 0, width: '100%', boxSizing: 'border-box' }}>
      <style>{`/* Friends — Soft Colorful Premium 2027 */
.ws-friends-page{font-family:Poppins,system-ui,sans-serif}.ws-friends-search-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:13px 2px 0;color:#4338CA;font-size:12px;font-weight:850;letter-spacing:.025em}.ws-friends-search-heading span{color:#8186A5;font-size:10px;font-weight:600;letter-spacing:0}.ws-friends-search>span:first-child{display:grid;place-items:center;width:36px;height:36px;flex:0 0 36px;border-radius:12px;background:linear-gradient(135deg,#EDE9FE,#DBEAFE);color:#5145CD;font-size:23px!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.9)}.ws-friends-search:focus-within{transform:translateY(-1px)}.ws-friends-search input::placeholder{color:#9298B1;opacity:1;font-weight:500}.ws-friends-people-count{display:inline-flex;align-items:center;justify-content:center;min-width:26px;padding:5px 9px;border-radius:999px;background:linear-gradient(135deg,#EDE9FE,#DBEAFE);color:#5145CD!important;font-weight:800}.ws-friends-eyebrow{display:inline-flex;align-items:center;gap:6px;padding:5px 9px;border-radius:999px;background:rgba(237,233,254,.9);color:#5B4BC4;font-size:10px;font-weight:850;letter-spacing:.12em}.ws-friends-search:focus-within{border-color:#A5B4FC!important;box-shadow:0 0 0 3px rgba(129,140,248,.13),0 7px 18px rgba(79,70,229,.07)!important}.ws-friends-row{animation:ws-friends-enter .28s ease both}.ws-friends-row:focus-within{border-color:#A5B4FC!important;box-shadow:0 0 0 3px rgba(129,140,248,.12)!important}.ws-friends-row button:focus-visible,.ws-friends-search button:focus-visible{outline:3px solid rgba(79,70,229,.28);outline-offset:2px}.ws-friends-row button:active{transform:scale(.96)}.ws-friends-actions{gap:6px!important}.ws-friends-actions button{min-height:40px!important;padding-left:11px!important;padding-right:11px!important;border-radius:10px!important}.ws-friends-row>div:first-child strong{font-size:13px!important}.ws-friends-row>div:first-child span{font-size:11px!important}.ws-friends-clear{display:grid;place-items:center;border:0;background:#EEF2FF;color:#4338CA;border-radius:10px;width:34px;height:34px;min-width:34px;cursor:pointer}@keyframes ws-friends-enter{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}@media(hover:hover){.ws-friends-row:hover{transform:translateY(-1px);border-color:#C7D2FE!important;box-shadow:0 8px 18px rgba(79,70,229,.075)!important}}@media(max-width:560px){.ws-friends-page{padding-left:12px!important;padding-right:12px!important}.ws-friends-row{grid-template-columns:minmax(0,1fr) auto!important;gap:7px!important}.ws-friends-actions{justify-content:flex-start!important}.ws-friends-actions button{flex:0 0 auto;min-height:40px!important;min-width:0!important}.ws-friends-page{padding-bottom:calc(80px + env(safe-area-inset-bottom))!important}}@media(prefers-reduced-motion:reduce){.ws-friends-row,.ws-friends-row button{animation:none!important;transition:none!important}.ws-friends-row:hover{transform:none!important}}@media(max-width:340px){.ws-friends-row{grid-template-columns:minmax(0,1fr)!important;gap:8px!important}.ws-friends-actions{justify-content:flex-start!important}.ws-friends-actions button{flex:1 1 auto!important}}@media(max-width:360px){.ws-friends-row{padding:7px!important}.ws-friends-actions{gap:5px!important}.ws-friends-actions button{padding:0 9px!important;font-size:10px!important;min-height:38px!important}}`}</style>
      <div className="ws-friends-page" style={styles.page}>
        <section className="ws-friends-hero" style={{ ...styles.hero, ...(searchFocused ? { padding: '10px 12px', marginBottom: 8, borderRadius: 14 } : {}) }}><div style={styles.glow} /><div style={{ position: 'relative', zIndex: 1 }}><div className="ws-friends-eyebrow" style={{ display: searchFocused ? 'none' : 'inline-flex' }}>✦ WORK SOCIAL</div><h1 style={{ ...styles.title, ...(searchFocused ? { display: 'none' } : {}) }}>{t('friends')}</h1><p style={{ ...styles.subtitle, ...(searchFocused ? { display: 'none' } : {}) }}>{t('friendsPageDescription')}</p><div className="ws-friends-search-heading"><strong>{t('findPeople')}</strong><span>{t('searchByName')}</span></div><div className="ws-friends-search" role="search" style={{ ...styles.searchWrap, marginTop: 7 }}><span aria-hidden="true">⌕</span><input ref={searchInputRef} type="search" inputMode="search" enterKeyHint="search" autoComplete="off" value={search} onFocus={() => setSearchFocused(true)} onBlur={() => setSearchFocused(false)} onChange={(e) => setSearch(e.target.value)} placeholder={t('searchPeople')} aria-label={t('searchPeople')} style={styles.search} />{search && <button type="button" onClick={() => setSearch('')} aria-label={t('clearSearch')} className="ws-friends-clear">×</button>}</div></div></section>
        {error && <p role="alert" style={styles.alert}>{error}</p>}
        {loading && <section style={styles.section}><WorkSocialPremiumLoader title={t('friends')} message={t('loadingSocialCircle')} /></section>}
        {!loading && requests.length > 0 && <section style={styles.section}><h2 style={styles.sectionTitle}><span>🤝 {t('friendRequests')}</span><span className="ws-friends-count" style={{ fontSize: 12, padding: '5px 9px', borderRadius: 999, background: '#EDE9FE', color: '#5B4BC4' }}>{requests.length}</span></h2>{requests.map((request) => { const sender = profiles.find((p) => p.id === request.sender_id); return <article key={request.id} className="ws-friends-row" style={styles.row}><div style={styles.identity}>{sender?.avatar_url ? <img src={sender.avatar_url} alt="" style={styles.avatar} /> : <div aria-hidden="true" style={styles.avatarFallback}>👤</div>}<div style={{ flex: 1, minWidth: 0 }}><strong style={{ display: 'block', fontSize: 15 }}>{sender?.display_name ?? t('user')}</strong><span style={{ color: '#85899a', fontSize: 12 }}>{t('wantsToConnect')}</span></div></div><div className="ws-friends-actions" style={styles.actions}><button type="button" onClick={() => void respond(request, 'accepted')} style={{ ...styles.buttonBase, ...styles.accept }}>{t('accept')}</button><button type="button" onClick={() => void respond(request, 'rejected')} style={{ ...styles.buttonBase, ...styles.reject }}>{t('reject')}</button></div></article>; })}</section>}
        {!loading && <section ref={resultsSectionRef} aria-label={search.trim() ? t('searchResults') : t('people')} style={{ ...styles.section, ...(searchFocused && resultsAvailableHeight !== null ? { maxHeight: resultsAvailableHeight, overflowY: 'auto', overscrollBehaviorY: 'contain', WebkitOverflowScrolling: 'touch', scrollPaddingBottom: 16 } : {}) }}><h2 style={styles.sectionTitle}><span>{search.trim() ? '🔎 ' + t('searchResults') : '✨ ' + t('people')}</span><span className="ws-friends-people-count" style={{ fontSize: 12, color: '#64748B' }}>{filtered.length} {t('people')}</span></h2>{filtered.map((p) => { const isFriend = friendIds.has(p.id); const isPending = pendingIds.has(p.id); const isFollowing = followingIds.has(p.id); return <article key={p.id} className="ws-friends-row" style={styles.row}><div style={styles.identity}><button type="button" onClick={() => navigate(`/profile/${encodeURIComponent(p.id)}`)} aria-label={`${t('openProfileOf')} ${p.display_name ?? t('user')}`} style={{ border: 0, background: 'transparent', padding: 0, cursor: 'pointer', flexShrink: 0 }}>{p.avatar_url ? <img src={p.avatar_url} alt="" style={styles.avatar} /> : <div aria-hidden="true" style={styles.avatarFallback}>👤</div>}</button><button type="button" onClick={() => navigate(`/profile/${encodeURIComponent(p.id)}`)} style={styles.nameButton}><strong style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.display_name ?? t('user')}</strong><span style={{ display: 'block', marginTop: 3, color: '#8a8e9f', fontSize: 12 }}>{isFriend ? t('friend') : isFollowing ? t('followingYou') : t('workSocialMember')}</span><span style={{ display: 'block', marginTop: 3 }}><OnlineStatusLabel status={presence[p.id]} /></span></button></div><div className="ws-friends-actions" style={styles.actions}><button type="button" onClick={() => void toggleFollow(p.id)} style={{ ...styles.buttonBase, ...(isFollowing ? styles.pending : styles.follow) }}>{isFollowing ? t('followingStatus') : t('follow')}</button><button type="button" onClick={() => isPending ? void cancelRequest(p.id) : void sendRequest(p.id)} disabled={isFriend} style={{ ...styles.buttonBase, ...(isFriend ? styles.friend : isPending ? styles.pending : styles.add), opacity: isFriend ? 1 : undefined }}>{isFriend ? t('friendsStatus') : isPending ? t('cancelRequest') : t('addAsFriend')}</button></div></article>; })}{!filtered.length && <div style={styles.empty}><div style={{ fontSize: 30, marginBottom: 8 }}>🫶</div><strong>{t('noPeopleFound')}</strong><div style={{ marginTop: 4, fontSize: 13 }}>{t('tryDifferentName')}</div></div>}</section>}
      </div>
    </main>
  );
}
