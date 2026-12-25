import { useLanguage } from '../../i18n/LanguageProvider';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { navigate, useOverlayBack } from '../navigationHistory';
import { supabase } from '../../lib/supabase/client';
import { ReactionPickerModal } from '../../features/posts/components/ReactionPickerModal';

type PostReaction = 'like' | 'love' | 'haha' | 'wow' | 'sad' | 'angry';
type CommentReaction = 'like' | 'dislike' | 'angry' | 'love' | 'sad' | 'laugh';
type Option<T extends string> = { value: T; emoji: string; label: string };
const postOptions: Option<PostReaction>[] = [
  { value: 'like', emoji: '👍', label: 'Like' }, { value: 'love', emoji: '❤️', label: 'Love' },
  { value: 'haha', emoji: '😂', label: 'Haha' }, { value: 'wow', emoji: '😮', label: 'Wow' },
  { value: 'sad', emoji: '😢', label: 'Sad' }, { value: 'angry', emoji: '😡', label: 'Angry' },
];
const commentOptions: Option<CommentReaction>[] = [
  { value: 'like', emoji: '👍', label: 'Like' }, { value: 'dislike', emoji: '👎', label: 'Dislike' },
  { value: 'angry', emoji: '😡', label: 'Angry' }, { value: 'love', emoji: '❤️', label: 'Love' },
  { value: 'sad', emoji: '😢', label: 'Sad' }, { value: 'laugh', emoji: '😂', label: 'Laugh' },
];
type Profile = { id: string; username: string | null; display_name: string | null; avatar_url: string | null };
type CommentRow = { id: string; post_id: string; page_id: string; profile_id: string; parent_comment_id: string | null; content: string; created_at: string };

export function PagePostSocial({ pageId, postId, viewerId }: { pageId: string; postId: string; viewerId: string }) {
  const { t } = useLanguage();
  const [postReactions, setPostReactions] = useState<Array<{ profile_id: string; reaction: PostReaction }>>([]);
  const [commentReactions, setCommentReactions] = useState<Array<{ comment_id: string; profile_id: string; reaction: CommentReaction }>>([]);
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [commentText, setCommentText] = useState('');
  const [replyTarget, setReplyTarget] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [expandedReplies, setExpandedReplies] = useState<Record<string, boolean>>({});
  const [postPickerOpen, setPostPickerOpen] = useState(false);
  const [commentPickerId, setCommentPickerId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useOverlayBack(expanded, () => { setExpanded(false); return true; });

  const load = useCallback(async () => {
    setLoading(true);
    const [postReactionResult, commentResult] = await Promise.all([
      supabase.from('page_post_reactions').select('profile_id,reaction').eq('post_id', postId),
      supabase.from('page_post_comments').select('id,post_id,page_id,profile_id,parent_comment_id,content,created_at').eq('post_id', postId).order('created_at', { ascending: true }).limit(200),
    ]);
    if (postReactionResult.error || commentResult.error) {
      setError((postReactionResult.error ?? commentResult.error)?.message ?? 'Page interactions could not be loaded.');
      setLoading(false);
      return;
    }
    const rows = (commentResult.data ?? []) as CommentRow[];
    setPostReactions((postReactionResult.data ?? []) as Array<{ profile_id: string; reaction: PostReaction }>);
    setComments(rows);
    const ids = [...new Set(rows.map(row => row.id))];
    const profileIds = [...new Set(rows.map(row => row.profile_id))];
    const [commentReactionResult, profileResult] = await Promise.all([
      ids.length ? supabase.from('page_post_comment_reactions').select('comment_id,profile_id,reaction').in('comment_id', ids) : Promise.resolve({ data: [], error: null }),
      profileIds.length ? supabase.from('profiles').select('id,username,display_name,avatar_url').in('id', profileIds) : Promise.resolve({ data: [], error: null }),
    ]);
    if (commentReactionResult.error || profileResult.error) {
      setError((commentReactionResult.error ?? profileResult.error)?.message ?? 'Page comment details could not be loaded.');
      setLoading(false);
      return;
    }
    setCommentReactions((commentReactionResult.data ?? []) as Array<{ comment_id: string; profile_id: string; reaction: CommentReaction }>);
    setProfiles(Object.fromEntries(((profileResult.data ?? []) as Profile[]).map(profile => [profile.id, profile])));
    setError('');
    setLoading(false);
  }, [postId]);

  useEffect(() => { void load(); }, [load]);

  const myPostReaction = postReactions.find(row => row.profile_id === viewerId)?.reaction ?? null;
  const postCounts = useMemo(() => postReactions.reduce((acc, row) => ({ ...acc, [row.reaction]: (acc[row.reaction] ?? 0) + 1 }), {} as Record<string, number>), [postReactions]);
  const postTotal = postReactions.length;
  const roots = comments.filter(row => !row.parent_comment_id);
  const postButton: React.CSSProperties = { minHeight: 31, padding: '4px 10px', border: '1px solid #E5E8F4', borderRadius: 999, background: 'linear-gradient(135deg,#FFFFFF,#F1F5FF)', color: '#53617D', fontSize: 11, fontWeight: 800, cursor: 'pointer' };

  const reactToPost = async (reaction: PostReaction) => {
    if (busy) return;
    setBusy(true);
    const result = myPostReaction === reaction
      ? await supabase.from('page_post_reactions').delete().eq('post_id', postId).eq('profile_id', viewerId)
      : await supabase.from('page_post_reactions').upsert({ post_id: postId, profile_id: viewerId, reaction }, { onConflict: 'post_id,profile_id' });
    setBusy(false);
    if (result.error) { setError(result.error.message); return; }
    setPostPickerOpen(false);
    await load();
  };

  const reactToComment = async (commentId: string, reaction: CommentReaction) => {
    if (busy) return;
    setBusy(true);
    const current = commentReactions.find(row => row.comment_id === commentId && row.profile_id === viewerId)?.reaction ?? null;
    const result = current === reaction
      ? await supabase.from('page_post_comment_reactions').delete().eq('comment_id', commentId).eq('profile_id', viewerId)
      : await supabase.from('page_post_comment_reactions').upsert({ comment_id: commentId, profile_id: viewerId, reaction }, { onConflict: 'comment_id,profile_id' });
    setBusy(false);
    if (result.error) { setError(result.error.message); return; }
    setCommentPickerId(null);
    await load();
  };

  const submitComment = async (parentId: string | null) => {
    const content = (parentId ? replyText : commentText).trim();
    if (!content || busy) return;
    setBusy(true);
    const result = await supabase.from('page_post_comments')
      .insert({ post_id: postId, page_id: pageId, profile_id: viewerId, parent_comment_id: parentId, content })
      .select('id,post_id,page_id,profile_id,parent_comment_id,content,created_at').single();
    setBusy(false);
    if (result.error) { setError(result.error.message); return; }
    if (parentId) { setReplyText(''); setReplyTarget(null); } else setCommentText('');
    setExpanded(true);
    await load();
  };

  const renderComment = (row: CommentRow, depth = 0) => {
    const person = profiles[row.profile_id];
    const myReaction = commentReactions.find(item => item.comment_id === row.id && item.profile_id === viewerId)?.reaction ?? null;
    const counts = commentReactions.filter(item => item.comment_id === row.id).reduce((acc, item) => ({ ...acc, [item.reaction]: (acc[item.reaction] ?? 0) + 1 }), {} as Record<string, number>);
    const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
    const children = depth === 0 ? comments.filter(item => item.parent_comment_id === row.id) : [];
    const visible = expandedReplies[row.id] ? children : children.slice(0, 2);
    return <div key={row.id} style={{ marginTop: 9, marginLeft: depth ? 15 : 0, paddingLeft: depth ? 9 : 0, borderLeft: depth ? '2px solid #DBEAFE' : 0, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
        <button type="button" onClick={() => navigate('/profile/' + encodeURIComponent(row.profile_id))} aria-label={'Open profile of ' + (person?.display_name ?? 'member')} style={{ padding: 0, border: 0, borderRadius: '50%', background: 'transparent', cursor: 'pointer' }}>
          {person?.avatar_url ? <img src={person.avatar_url} alt="" width={29} height={29} style={{ display: 'block', borderRadius: '50%', objectFit: 'cover' }} /> : <span style={{ width: 29, height: 29, display: 'grid', placeItems: 'center', borderRadius: '50%', background: '#EFF6FF', color: '#315DAB', fontSize: 11, fontWeight: 850 }}>{(person?.display_name ?? person?.username ?? 'U').slice(0,1).toUpperCase()}</span>}
        </button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <strong style={{ color: '#26334D', fontSize: 11 }}>{person?.display_name ?? person?.username ?? 'Work Social member'}</strong>
          <small style={{ marginLeft: 7, color: '#8A91A4', fontSize: 9 }}>{new Date(row.created_at).toLocaleString()}</small>
          <p style={{ margin: '3px 0 4px', color: '#34415B', fontSize: 12, lineHeight: 1.45, overflowWrap: 'anywhere' }}>{row.content}</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" onClick={() => setCommentPickerId(row.id)} disabled={busy} style={{ border: 0, padding: 3, background: 'transparent', color: '#6254B2', fontSize: 10, fontWeight: 800, cursor: 'pointer' }}>{myReaction ? commentOptions.find(item => item.value === myReaction)?.emoji : '♡'} React</button>
            {total > 0 && <span style={{ color: '#687493', fontSize: 10 }}>{Object.entries(counts).map(([key,value]) => commentOptions.find(item => item.value === key)?.emoji + ' ' + value).join('  ')} · {total > 99 ? '99+' : total}</span>}
            {depth === 0 && <button type="button" onClick={() => { setReplyTarget(row.id); setReplyText(''); setExpanded(true); }} style={{ ...postButton, minHeight: 25, padding: '2px 9px', color: '#6254B2', background: 'linear-gradient(135deg,#F4F0FF,#EEF5FF)' }}>{t('reply')}</button>}
          </div>
          {depth === 0 && replyTarget === row.id && <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
            <input value={replyText} onChange={event => setReplyText(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); void submitComment(row.id); } }} placeholder="Write a reply…" style={{ flex: 1, minWidth: 0, minHeight: 36, padding: '7px 9px', border: '1px solid #DCE3F2', borderRadius: 10, fontSize: 12 }} />
            <button type="button" onClick={() => void submitComment(row.id)} disabled={busy || !replyText.trim()} style={postButton}>{t('send')}</button>
            <button type="button" onClick={() => { setReplyTarget(null); setReplyText(''); }} style={postButton}>×</button>
          </div>}
          {depth === 0 && children.length > 0 && <div>{visible.map(child => renderComment(child, 1))}{children.length > 2 && <button type="button" onClick={() => setExpandedReplies(current => ({ ...current, [row.id]: !current[row.id] }))} style={{ ...postButton, marginTop: 5, color: '#2563EB' }}>{expandedReplies[row.id] ? 'Hide replies' : 'See ' + (children.length - 2) + ' more replies'}</button>}</div>}
        </div>
      </div>
    </div>;
  };

  return <div className="ws-page-post-social" style={{ marginTop: 10, paddingTop: 9, borderTop: '1px solid #E8EAF2' }}>
    <style>{`
      .ws-page-post-social{margin-top:11px!important;padding-top:11px!important;border-top-color:#E8E3F2!important;color:#34405A}
      .ws-page-post-social>div:first-child>button{min-height:34px!important;border:1px solid #E5DFF3!important;border-radius:999px!important;background:linear-gradient(120deg,#F4F0FF,#EEF5FF)!important;color:#5D50BC!important}
      .ws-page-post-social section{border-color:#E6E0F2!important;border-radius:15px!important;background:linear-gradient(145deg,#FFFFFF,#FAF8FF)!important}
      .ws-page-post-social input{border-color:#E1E5EF!important;border-radius:12px!important;background:#FFFFFF!important;color:#273149!important;font-size:13px!important}
      .ws-page-post-social input:focus{outline:none!important;border-color:#9A8BEA!important;box-shadow:0 0 0 3px #F0ECFF!important}
      .ws-page-post-social button:focus-visible{outline:2px solid #A99AEF!important;outline-offset:2px}
      @media(prefers-reduced-motion:reduce){.ws-page-post-social *{transition:none!important}}
    `}</style>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <button type="button" onClick={() => setPostPickerOpen(true)} disabled={busy} style={{ ...postButton, color: myPostReaction ? '#5145A5' : '#53617D', background: myPostReaction ? 'linear-gradient(135deg,#EEF2FF,#FCE7F3)' : postButton.background }}>
        {myPostReaction ? postOptions.find(item => item.value === myPostReaction)?.emoji + ' ' + postOptions.find(item => item.value === myPostReaction)?.label : '♡ React'}{postTotal ? ' · ' + (postTotal > 99 ? '99+' : postTotal) : ''}
      </button>
      {postTotal > 0 && <span style={{ color: '#687493', fontSize: 10, minWidth: 0 }}>{postOptions.filter(item => postCounts[item.value]).map(item => item.emoji + ' ' + postCounts[item.value]).join('  ')}</span>}
      <button type="button" onClick={() => setExpanded(value => !value)} aria-expanded={expanded} style={postButton}>💬 Comments{comments.length ? ' · ' + (comments.length > 99 ? '99+' : comments.length) : ''}</button>
    </div>
    {expanded && <section style={{ marginTop: 9, padding: 10, border: '1px solid #E7E2F2', borderRadius: 14, background: 'linear-gradient(145deg,#FFFFFF,#F8F6FF 58%,#F1F7FF)' }}>
      <div style={{ maxHeight: 340, overflowY: 'auto', overscrollBehavior: 'contain' }}>
        {loading ? <p style={{ margin: 0, padding: 12, textAlign: 'center', color: '#827A9D', fontSize: 11 }}>{t('loadingComments')}</p> : roots.length ? roots.map(row => renderComment(row)) : <p style={{ margin: 0, padding: 12, textAlign: 'center', color: '#827A9D', fontSize: 11 }}>{t('startConversation')}</p>}
      </div>
      <div style={{ display: 'flex', gap: 7, marginTop: 8 }}>
        <input value={commentText} onChange={event => setCommentText(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); void submitComment(null); } }} placeholder="Write a comment…" style={{ flex: 1, minWidth: 0, minHeight: 38, padding: '8px 10px', border: '1px solid #DCE3F2', borderRadius: 11, fontSize: 12 }} />
        <button type="button" onClick={() => void submitComment(null)} disabled={busy || !commentText.trim()} style={postButton}>{t('send')}</button>
      </div>
    </section>}
    {error && <p role="alert" style={{ margin: '7px 0 0', color: '#B42318', fontSize: 11 }}>{error}</p>}
    <ReactionPickerModal open={postPickerOpen} title="React to Page post" options={postOptions} selected={myPostReaction}
      onClose={() => setPostPickerOpen(false)} onSelect={value => void reactToPost(value as PostReaction)} disabled={busy} />
    <ReactionPickerModal open={Boolean(commentPickerId)} title="React to Page comment" options={commentOptions}
      selected={commentPickerId ? commentReactions.find(row => row.comment_id === commentPickerId && row.profile_id === viewerId)?.reaction ?? null : null}
      onClose={() => setCommentPickerId(null)} onSelect={value => { const id = commentPickerId; if (id) void reactToComment(id, value as CommentReaction); }} disabled={busy} />
  </div>;
}
