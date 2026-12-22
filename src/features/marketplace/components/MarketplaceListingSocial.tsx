import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../../lib/supabase/client';

type Reaction = 'like' | 'love' | 'haha' | 'wow' | 'sad' | 'angry';
type ReactionRow = { profile_id: string; reaction: Reaction };
type CommentRow = { id: string; profile_id: string; content: string; created_at: string; profiles?: { display_name: string | null; username: string | null; avatar_url: string | null } | null };
const options: { value: Reaction; emoji: string; label: string }[] = [
  { value: 'like', emoji: '👍', label: 'Like' }, { value: 'love', emoji: '❤️', label: 'Love' },
  { value: 'haha', emoji: '😂', label: 'Haha' }, { value: 'wow', emoji: '😮', label: 'Wow' },
  { value: 'sad', emoji: '😢', label: 'Sad' }, { value: 'angry', emoji: '😡', label: 'Angry' },
];

export function MarketplaceListingSocial({ listingId, profileId }: { listingId: string; profileId: string }) {
  const [reactions, setReactions] = useState<ReactionRow[]>([]);
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [comment, setComment] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [reactionResult, commentResult] = await Promise.all([
      supabase.from('marketplace_listing_reactions').select('profile_id,reaction').eq('listing_id', listingId),
      supabase.from('marketplace_listing_comments').select('id,profile_id,content,created_at,profiles!marketplace_listing_comments_profile_id_fkey(display_name,username,avatar_url)').eq('listing_id', listingId).order('created_at', { ascending: true }).limit(100),
    ]);
    if (reactionResult.error || commentResult.error) {
      setError((reactionResult.error ?? commentResult.error)?.message ?? 'Interactions could not be loaded.');
    } else {
      setReactions((reactionResult.data ?? []) as ReactionRow[]);
      setComments((commentResult.data ?? []) as unknown as CommentRow[]);
      setError('');
    }
    setLoading(false);
  }, [listingId]);

  useEffect(() => { void load(); }, [load]);

  const myReaction = reactions.find((row) => row.profile_id === profileId)?.reaction ?? null;
  const counts = useMemo(() => reactions.reduce((all, row) => ({ ...all, [row.reaction]: (all[row.reaction] ?? 0) + 1 }), {} as Record<string, number>), [reactions]);
  const total = reactions.length;

  const react = async (reaction: Reaction) => {
    setSaving(true); setError('');
    const result = myReaction === reaction
      ? await supabase.from('marketplace_listing_reactions').delete().eq('listing_id', listingId).eq('profile_id', profileId)
      : await supabase.from('marketplace_listing_reactions').upsert({ listing_id: listingId, profile_id: profileId, reaction }, { onConflict: 'listing_id,profile_id' });
    setSaving(false);
    if (result.error) { setError(result.error.message); return; }
    setPickerOpen(false); await load();
  };

  const addComment = async () => {
    const content = comment.trim();
    if (!content || saving) return;
    setSaving(true); setError('');
    const result = await supabase.from('marketplace_listing_comments').insert({ listing_id: listingId, profile_id: profileId, content }).select('id,profile_id,content,created_at,profiles!marketplace_listing_comments_profile_id_fkey(display_name,username,avatar_url)').single();
    setSaving(false);
    if (result.error) { setError(result.error.message); return; }
    if (result.data) setComments((current) => [...current, result.data as unknown as CommentRow]);
    setComment('');
    setExpanded(true);
  };

  const button: React.CSSProperties = { minHeight: 36, padding: '6px 10px', border: '1px solid #E7E7F2', borderRadius: 11, background: 'linear-gradient(135deg,#FFFFFF,#F5F3FF)', color: '#514B73', fontSize: 11, fontWeight: 750, cursor: 'pointer' };

  return <section aria-label="Listing reactions and comments" style={{ marginTop: 11, paddingTop: 10, borderTop: '1px solid #EEEAF6' }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 7 }}>
      <div style={{ position: 'relative' }}>
        <button type="button" style={{ ...button, background: myReaction ? 'linear-gradient(135deg,#EEF2FF,#FCE7F3)' : button.background, color: myReaction ? '#5145A5' : button.color }} aria-haspopup="true" aria-expanded={pickerOpen} onClick={() => setPickerOpen((value) => !value)} disabled={saving}>
          {myReaction ? options.find((item) => item.value === myReaction)?.emoji : '♡'} {myReaction ? options.find((item) => item.value === myReaction)?.label : 'React'}{total ? ` · ${total}` : ''}
        </button>
        {pickerOpen && <div role="group" aria-label="Choose reaction" style={{ position: 'absolute', left: 0, bottom: 'calc(100% + 7px)', zIndex: 30, display: 'flex', gap: 4, padding: 7, border: '1px solid #E7E3F3', borderRadius: 14, background: '#FFFFFF', boxShadow: '0 12px 30px rgba(54,45,100,.16)' }}>
          {options.map((item) => <button key={item.value} type="button" title={item.label} aria-label={item.label} onClick={() => void react(item.value)} disabled={saving} style={{ width: 34, height: 34, border: 0, borderRadius: 9, background: myReaction === item.value ? '#EEF2FF' : 'transparent', fontSize: 21, cursor: 'pointer' }}>{item.emoji}</button>)}
        </div>}
      </div>
      <button type="button" style={button} onClick={() => setExpanded((value) => !value)} aria-expanded={expanded}>💬 Comments{comments.length ? ` · ${comments.length}` : ''}</button>
    </div>
    {expanded && <div style={{ marginTop: 10, padding: 10, border: '1px solid #E8E2F4', borderRadius: 15, background: 'linear-gradient(145deg,#FFFFFF,#F8F6FF 58%,#F1F7FF)' }}>
      <div style={{ display: 'grid', gap: 9, maxHeight: 250, overflowY: 'auto', overscrollBehavior: 'contain' }}>
        {loading ? <p style={{ margin: 0, color: '#77718C', fontSize: 11 }}>Loading comments…</p> : comments.length ? comments.map((item) => {
          const person = Array.isArray(item.profiles) ? item.profiles[0] : item.profiles;
          const name = person?.display_name || person?.username || 'Work Social member';
          return <div key={item.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, minWidth: 0 }}>
            {person?.avatar_url ? <img src={person.avatar_url} alt="" width={30} height={30} style={{ width: 30, height: 30, flex: '0 0 30px', borderRadius: '50%', objectFit: 'cover' }} /> : <span aria-hidden="true" style={{ width: 30, height: 30, flex: '0 0 30px', display: 'grid', placeItems: 'center', borderRadius: '50%', background: '#EDE9FE', color: '#62558F', fontSize: 12, fontWeight: 800 }}>{name.slice(0, 1).toUpperCase()}</span>}
            <div style={{ minWidth: 0, flex: 1, padding: '7px 9px', borderRadius: '5px 13px 13px 13px', background: '#FFFFFF', border: '1px solid #EEEAF6' }}><strong style={{ display: 'block', marginBottom: 2, color: '#514B73', fontSize: 11 }}>{name}</strong><span style={{ color: '#273044', fontSize: 12, lineHeight: 1.45, overflowWrap: 'anywhere' }}>{item.content}</span></div>
          </div>;
        }) : <div style={{ padding: '15px 8px', textAlign: 'center', color: '#827A9D', fontSize: 11 }}>Start the conversation — add the first comment.</div>}
      </div>
      <div style={{ display: 'flex', gap: 7, marginTop: 10, padding: 4, border: '1px solid #E8E2F4', borderRadius: 12, background: '#FFFFFF' }}>
        <input value={comment} onChange={(event) => setComment(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void addComment(); } }} placeholder="Write a comment…" aria-label="Write a comment" style={{ minWidth: 0, flex: 1, minHeight: 38, padding: '7px 8px', border: 0, outline: 'none', background: 'transparent', color: '#273044', fontSize: 12 }} />
        <button type="button" onClick={() => void addComment()} disabled={!comment.trim() || saving} style={{ ...button, minHeight: 36, background: 'linear-gradient(135deg,#6D5AE6,#4389F5)', color: '#FFFFFF', border: 0, opacity: !comment.trim() || saving ? .55 : 1 }}>{saving ? '…' : 'Send'}</button>
      </div>
      {error && <p role="alert" style={{ margin: '7px 2px 0', color: '#B42318', fontSize: 11 }}>{error}</p>}
    </div>}
  </section>;
}
