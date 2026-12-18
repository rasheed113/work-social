import { useEffect, useRef, useState } from 'react';
import { createPost, type PostAttachmentInput, type PostLocationInput } from '../api/createPost';
import { supabase } from '../../../lib/supabase/client';

interface CreatePostFormProps { profileId: string; onCreated: () => void; }
type SelectedFile = PostAttachmentInput & { preview: string };

const cardStyle: React.CSSProperties = { position: 'relative', overflow: 'hidden', padding: 10, border: '1px solid #E5E7EB', borderRadius: 16, background: '#FFFFFF', boxShadow: '0 2px 8px rgba(17,24,39,.06)' };
const actionStyle: React.CSSProperties = { minHeight: 30, padding: '0 9px', border: '1px solid #E5E7EB', borderRadius: 10, background: '#F8F9FA', color: '#4B5563', fontWeight: 800, fontSize: 12, boxShadow: '0 1px 2px rgba(17,24,39,.04)', cursor: 'pointer' };

export function CreatePostForm({ profileId, onCreated }: CreatePostFormProps) {
  const [content, setContent] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<SelectedFile[]>([]);
  const [location, setLocation] = useState<PostLocationInput | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [friends, setFriends] = useState<{id:string;display_name:string|null;avatar_url:string|null}[]>([]);
  const [taggedProfileIds, setTaggedProfileIds] = useState<string[]>([]);
  const [showTagPicker, setShowTagPicker] = useState(false);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => () => selectedFiles.forEach((item) => URL.revokeObjectURL(item.preview)), [selectedFiles]);
  useEffect(() => {
    let active = true;
    const loadFriends = async () => {
      const { data: rows, error: friendsError } = await supabase.from('friends').select('profile_a_id,profile_b_id').or(`profile_a_id.eq.${profileId},profile_b_id.eq.${profileId}`);
      if (friendsError) { if (active) setError(friendsError.message); return; }
      const ids = [...new Set((rows ?? []).map((row:any) => row.profile_a_id === profileId ? row.profile_b_id : row.profile_a_id))];
      if (!ids.length) { if (active) setFriends([]); return; }
      const { data: people, error: peopleError } = await supabase.from('profiles').select('id,display_name,avatar_url').in('id',ids).order('display_name');
      if (peopleError) { if (active) setError(peopleError.message); return; }
      if (active) setFriends(people ?? []);
    };
    void loadFriends();
    return () => { active = false; };
  }, [profileId]);


  function chooseMedia() { mediaInputRef.current?.click(); }
  function chooseFile() { fileInputRef.current?.click(); }
  function addFiles(event: React.ChangeEvent<HTMLInputElement>, kind: 'image' | 'video' | 'file') {
    const next = Array.from(event.target.files ?? []).map((file) => ({ file, kind, preview: URL.createObjectURL(file) }));
    setSelectedFiles((current) => [...current, ...next]); event.target.value = '';
  }
  function onMedia(event: React.ChangeEvent<HTMLInputElement>) {
    const next = Array.from(event.target.files ?? []).map((file) => ({ file, kind: file.type.startsWith('video/') ? 'video' as const : 'image' as const, preview: URL.createObjectURL(file) }));
    setSelectedFiles((current) => [...current, ...next]); event.target.value = '';
  }
  function getLocation() {
    if (!navigator.geolocation) return setError('Location is not supported by this browser.');
    setLocationLoading(true); setError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => { setLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude }); setLocationLoading(false); },
      (geoError) => { setError(geoError.message || 'Unable to get your location.'); setLocationLoading(false); },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }
  async function submit() {
    setSaving(true); setError(null);
    const { data: createdPost, error: createError } = await createPost(profileId, content, selectedFiles.map(({ file, kind }) => ({ file, kind })), location);
    if (createError || !createdPost) { setError(createError?.message ?? 'Post could not be created.'); setSaving(false); return; }
    if (taggedProfileIds.length) {
      const { error: tagError } = await supabase.rpc('request_post_tags', { p_post_id: createdPost.id, p_tagged_profile_ids: taggedProfileIds });
      if (tagError) { setError('Post was created, but tag requests could not be sent: ' + tagError.message); setSaving(false); onCreated(); return; }
    }
    selectedFiles.forEach((item) => URL.revokeObjectURL(item.preview));
    setSelectedFiles([]); setLocation(null); setContent(''); setTaggedProfileIds([]); setShowTagPicker(false); setSaving(false); onCreated();
  }
  const canPost = Boolean(content.trim() || selectedFiles.length || location);
  return <section style={cardStyle}>
    <div aria-hidden="true" style={{ position: 'absolute', top: -75, right: -65, width: 155, height: 155, borderRadius: '50%', background: 'none', pointerEvents: 'none' }} />
    <header style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
      <div style={{ minWidth: 0 }}><h2 style={{ margin: 0, fontSize: 15, lineHeight: 1.1, fontWeight: 900, color: '#111827', letterSpacing: '-.015em', textShadow: 'none' }}>Create post</h2><small style={{ display: 'block', marginTop: 2, color: '#6B7280', fontWeight: 650, fontSize: 10.5, lineHeight: 1.2 }}>Share something with your community</small></div>
      <span aria-hidden="true" style={{ width: 27, height: 27, flexShrink: 0, display: 'grid', placeItems: 'center', border: '1px solid #BFDBFE', borderRadius: 9, color: '#2563EB', fontSize: 13, background: '#EFF6FF', boxShadow: '0 1px 2px rgba(37,99,235,.08)' }}>✦</span>
    </header>
    <textarea value={content} onChange={(event) => setContent(event.target.value)} placeholder="What's happening?" disabled={saving} style={{ width: '100%', minHeight: 46, height: 50, boxSizing: 'border-box', resize: 'vertical', padding: '7px 9px', border: '1px solid #E5E7EB', borderRadius: 11, outline: 'none', background: '#FFFFFF', color: '#111827', fontSize: 13, lineHeight: 1.3, boxShadow: '0 1px 2px rgba(17,24,39,.04)' }} />
    <input ref={mediaInputRef} type="file" accept="image/*,video/*" multiple hidden onChange={onMedia} />
    <input ref={fileInputRef} type="file" hidden onChange={(event) => addFiles(event, 'file')} />
    <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap', margin: '6px 0 0' }}>
      <button type="button" onClick={chooseMedia} disabled={saving} style={actionStyle}>📷 Photo / Video</button>
      <button type="button" onClick={chooseFile} disabled={saving} style={actionStyle}>📎 File</button>
      <button type="button" onClick={getLocation} disabled={saving || locationLoading} style={actionStyle}>📍 {locationLoading ? 'Getting location…' : 'Location'}</button>
      <button type="button" onClick={() => setShowTagPicker(value => !value)} disabled={saving || !friends.length} style={actionStyle}>@ Tag friends{taggedProfileIds.length ? ` (${taggedProfileIds.length})` : ''}</button>
      <button type="button" onClick={() => void submit()} disabled={saving || !canPost} style={{ marginLeft: 'auto', minHeight: 30, padding: '0 13px', border: '1px solid #1D4ED8', borderRadius: 10, color: saving || !canPost ? '#6B7280' : '#FFFFFF', fontWeight: 900, fontSize: 12, background: saving || !canPost ? '#E5E7EB' : '#2563EB', boxShadow: saving || !canPost ? 'none' : '0 2px 6px rgba(37,99,235,.16)', cursor: saving || !canPost ? 'not-allowed' : 'pointer' }}>{saving ? 'Posting…' : 'Post'}</button>
    </div>
    {showTagPicker && <div style={{marginTop:8,padding:10,border:'1px solid #DBEAFE',borderRadius:11,background:'#EFF6FF'}}>
      <strong style={{display:'block',fontSize:12,color:'#1D4ED8',marginBottom:6}}>Tag friends · approval required</strong>
      {friends.length ? friends.map(friend => <label key={friend.id} style={{display:'flex',alignItems:'center',gap:8,minHeight:36,padding:'4px 2px',fontSize:12,color:'#111827'}}>
        <input type="checkbox" checked={taggedProfileIds.includes(friend.id)} disabled={saving} onChange={event=>setTaggedProfileIds(current=>event.target.checked?[...current,friend.id]:current.filter(id=>id!==friend.id))}/>
        {friend.avatar_url ? <img src={friend.avatar_url} alt="" width={25} height={25} style={{borderRadius:'50%',objectFit:'cover'}}/> : <span aria-hidden="true">👤</span>}
        <span>{friend.display_name ?? 'Work Social friend'}</span>
      </label>) : <small>No friends available to tag.</small>}
      <small style={{display:'block',marginTop:5,color:'#64748B'}}>Tagged friends receive a request. Their profile timeline updates only after they accept.</small>
    </div>}
    {selectedFiles.length > 0 && <div style={{ display: 'grid', gap: 6, marginTop: 7, marginBottom: 7 }}>
      {selectedFiles.map((item, index) => <div key={`${item.file.name}-${index}`} style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0, padding: 6, borderRadius: 11, background: '#F8F9FA' }}>
        {item.kind === 'image' ? <img src={item.preview} alt={item.file.name} width={64} height={64} style={{ objectFit: 'cover', borderRadius: 9, flexShrink: 0 }} /> : item.kind === 'video' ? <video src={item.preview} width={110} height={64} controls style={{ maxWidth: '100%', borderRadius: 9, flexShrink: 0 }} /> : <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>📎 {item.file.name}</span>}
        <button type="button" className="ws-destructive-action" onClick={() => setSelectedFiles((current) => current.filter((_, i) => i !== index))} disabled={saving} style={{ ...actionStyle, marginLeft: 'auto', minHeight: 28, padding: '0 8px', flexShrink: 0 }}>Remove</button>
      </div>)}
    </div>}
    {location && <p style={{ margin: '6px 0 0', padding: '7px 9px', borderRadius: 10, background: 'rgba(16,185,129,.08)', color: '#047857', fontSize: 11, fontWeight: 700 }}>📍 Location attached ({location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}) <button type="button" onClick={() => setLocation(null)} disabled={saving} style={{ ...actionStyle, minHeight: 27, marginLeft: 5, padding: '0 8px', color: '#047857' }}>Remove</button></p>}
    {error && <p role="alert" style={{ margin: '6px 0 0', padding: '7px 9px', borderRadius: 10, background: 'rgba(239,68,68,.08)', color: '#b91c1c', fontSize: 11, fontWeight: 700 }}>{error}</p>}
  </section>;
}
