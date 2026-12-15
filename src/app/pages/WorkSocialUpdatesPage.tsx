import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase/client';

type StatusRow = { id: string; profile_id: string; text_content: string | null; media_path: string | null; media_type: 'text'|'image'|'video'; created_at: string; expires_at: string };
type ProfileRow = { id: string; display_name: string | null; username: string | null; avatar_url: string | null };
type StatusView = { status_id: string; viewer_id: string; viewed_at: string };

const BUCKET = 'work-social-status-media';
const timeLabel = (value: string) => new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(value));

export function WorkSocialUpdatesPage({ profileId }: { profileId: string }) {
  const [statuses, setStatuses] = useState<StatusRow[]>([]);
  const [profiles, setProfiles] = useState<Record<string, ProfileRow>>({});
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [views, setViews] = useState<StatusView[]>([]);
  const [draft, setDraft] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [active, setActive] = useState<StatusRow | null>(null);
  const [seenOpen, setSeenOpen] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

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
        const uploaded = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
        if (uploaded.error) throw uploaded.error;
      }
      const { error: insertError } = await supabase.from('work_social_statuses').insert({
        profile_id: profileId, text_content: text || null, media_path: path, media_type: mediaType,
      });
      if (insertError) {
        if (path) await supabase.storage.from(BUCKET).remove([path]);
        throw insertError;
      }
      setDraft(''); setFile(null); if (fileRef.current) fileRef.current.value = '';
      await load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Update publish nahi ho saka.'); }
    finally { setSaving(false); }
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
    setActive(null); await load();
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
      .ws-status-viewer{position:fixed;inset:0;z-index:5000;background:#0B1220;display:flex;align-items:center;justify-content:center;padding:16px}
      .ws-status-viewer-card{width:min(560px,100%);max-height:90dvh;overflow:auto;border-radius:18px;background:#fff;color:#111827;padding:14px}
      .ws-status-viewer-media{display:block;width:100%;max-height:65dvh;object-fit:contain;border-radius:12px;background:#111827}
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
        <button className="ws-status-btn ws-status-publish" type="button" disabled={saving||(!draft.trim()&&!file)} onClick={()=>void createStatus()}>{saving?'Posting…':'Share update'}</button>
      </div>
    </section>
    {error && <div className="ws-status-error" role="alert">{error}</div>}
    <section aria-label="Recent updates"><h2 style={{fontSize:17,fontWeight:800,margin:'18px 2px 10px'}}>Recent updates</h2>
      {loading ? <p>Loading updates…</p> : !statuses.length ? <div className="ws-status-card" style={{textAlign:'center',color:'#6B7280'}}>No active updates yet. Share the first My Day.</div> : <div className="ws-status-list">
        {ownStatuses.length>0 && <div style={{fontSize:12,fontWeight:800,color:'#6B7280',margin:'4px 2px'}}>MY UPDATES</div>}
        {statuses.map(row => <div key={row.id} style={{display:'flex',alignItems:'center',gap:8}}>
          <button type="button" className="ws-status-row" onClick={()=>void openStatus(row)}>
            <span className="ws-status-ring"><img src={profiles[row.profile_id]?.avatar_url || ''} alt=""/></span>
            <span style={{minWidth:0,flex:1}}><span className="ws-status-name">{row.profile_id===profileId?'My Day':displayName(row.profile_id)}</span><span className="ws-status-time">{timeLabel(row.created_at)} · expires {timeLabel(row.expires_at)}</span></span>
            {row.profile_id===profileId && <span className="ws-status-seen">{seenBy(row.id).length} seen</span>}
          </button>
          {row.profile_id===profileId && <button type="button" className="ws-status-btn" onClick={()=>setSeenOpen(seenOpen===row.id?null:row.id)}>Seen list</button>}
        </div>)}
      </div>}
    </section>
    {seenOpen && <section className="ws-status-card" aria-label="Status viewers"><strong>Seen by · {seenBy(seenOpen).length}</strong>{seenBy(seenOpen).length ? seenBy(seenOpen).map(view=><div key={view.viewer_id} style={{padding:'8px 0',borderBottom:'1px solid #E5E7EB',fontSize:14}}>{displayName(view.viewer_id)} <span style={{color:'#6B7280',fontSize:12}}>{timeLabel(view.viewed_at)}</span></div>) : <p style={{color:'#6B7280'}}>No one has seen this update yet.</p>}</section>}
    {active && <div className="ws-status-viewer" role="dialog" aria-modal="true" aria-label="View status" onClick={()=>setActive(null)}><div className="ws-status-viewer-card" onClick={event=>event.stopPropagation()}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,marginBottom:12}}><strong>{active.profile_id===profileId?'My Day':displayName(active.profile_id)}</strong><button className="ws-status-btn" type="button" onClick={()=>setActive(null)}>Close</button></div>
      {active.media_path && urls[active.media_path] && (active.media_type==='video' ? <video className="ws-status-viewer-media" src={urls[active.media_path]} controls playsInline/> : <img className="ws-status-viewer-media" src={urls[active.media_path]} alt="Status media"/>)}
      {active.text_content && <p style={{fontSize:17,lineHeight:1.6,whiteSpace:'pre-wrap'}}>{active.text_content}</p>}
      <small style={{color:'#6B7280'}}>Posted {timeLabel(active.created_at)} · expires {timeLabel(active.expires_at)}</small>
      {active.profile_id===profileId && <button className="ws-status-btn" type="button" style={{display:'block',marginTop:14,color:'#B91C1C',borderColor:'#FECACA',background:'#FEF2F2'}} onClick={()=>void deleteStatus(active)}>Delete update</button>}
    </div></div>}
  </main>;
}
