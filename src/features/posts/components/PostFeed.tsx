import { useEffect, useRef, useState, type JSX } from 'react';
import { listPosts, type PostFeedScope } from '../api/listPosts';
import { deletePost } from '../api/deletePost';
import { updatePost } from '../api/updatePost';
import { updatePostPrivacy, type PostPrivacy } from '../api/updatePostPrivacy';
import { supabase } from '../../../lib/supabase/client';
import { navigate } from '../../../app/navigationHistory';
import { useOnlinePresence } from '../../presence/useOnlinePresence';
import { OnlineStatusLabel } from '../../presence/OnlineStatusLabel';

interface PostFeedProps { refreshKey: number; profileId: string; feedProfileId?: string; scope?: PostFeedScope; }
type ReactionName = 'like' | 'love' | 'haha' | 'wow' | 'sad' | 'angry';
type CommentReactionName = 'like' | 'dislike' | 'angry' | 'love' | 'sad' | 'laugh';
const commentReactionOptions: { value: CommentReactionName; emoji: string; label: string }[] = [
  { value: 'like', emoji: '👍', label: 'Like' }, { value: 'dislike', emoji: '👎', label: 'Dislike' },
  { value: 'angry', emoji: '😡', label: 'Angry' }, { value: 'love', emoji: '❤️', label: 'Love' },
  { value: 'sad', emoji: '😢', label: 'Sad' }, { value: 'laugh', emoji: '😂', label: 'Laugh' },
];
const commentReactionEmoji = Object.fromEntries(commentReactionOptions.map((item) => [item.value, item.emoji])) as Record<CommentReactionName, string>;
const privacyLabels: Record<PostPrivacy, string> = { public: '🌎 Public', friends: '👥 Friends', private: '🔒 Only me' };
const reactionOptions: { value: ReactionName; emoji: string; label: string }[] = [
  { value: 'like', emoji: '👍', label: 'Like' }, { value: 'love', emoji: '❤️', label: 'Love' }, { value: 'haha', emoji: '😂', label: 'Haha' },
  { value: 'wow', emoji: '😮', label: 'Wow' }, { value: 'sad', emoji: '😢', label: 'Sad' }, { value: 'angry', emoji: '😡', label: 'Angry' },
];
const reactionEmoji = Object.fromEntries(reactionOptions.map((item) => [item.value, item.emoji])) as Record<ReactionName, string>;

type CommentProfile = { id: string; username: string | null; display_name: string | null; avatar_url: string | null };
type CommentRow = {
  id: string; post_id: string; profile_id: string; parent_comment_id: string | null; content: string;
  created_at: string; updated_at: string; profiles?: CommentProfile | CommentProfile[] | null;
};
const commentProfile = (comment: CommentRow): CommentProfile | null => Array.isArray(comment.profiles) ? (comment.profiles[0] ?? null) : (comment.profiles ?? null);

type LightboxMedia = { type: 'image' | 'video'; url: string; alt?: string };
type SharedPagePreview={id:string;name:string;slug:string|null;category:string;profile_photo_url:string|null;cover_photo_url:string|null};
function findSharedPageLink(content:string):{key:string;before:string;after:string}|null{
 const candidates=content.match(/https?:\/\/[^\s<>"']+/g)??[];
 for(const raw of candidates){
  const cleaned=raw.replace(/[),.!?\]}]+$/,'');
  try{
   const parsed=new URL(cleaned);
   const match=parsed.origin===window.location.origin?parsed.pathname.match(/^\/pages\/([^/]+)\/?$/):null;
   if(match)return{key:decodeURIComponent(match[1]),before:content.slice(0,content.indexOf(raw)),after:content.slice(content.indexOf(raw)+cleaned.length)};
  }catch{}
 }
 return null;
}

const glassCard: React.CSSProperties = { background: 'linear-gradient(150deg,rgba(255,255,255,.98),rgba(246,251,255,.94))', border: '1px solid rgba(148,183,220,.28)', boxShadow: '0 10px 26px rgba(31,76,128,.065),inset 0 1px 0 rgba(255,255,255,.96)', backdropFilter: 'blur(12px)' };
const softButton: React.CSSProperties = { border: '1px solid rgba(37,99,235,.15)', borderRadius: 12, background: 'linear-gradient(135deg,rgba(255,255,255,.98),rgba(239,248,255,.92))', color: '#36516F', boxShadow: '0 3px 10px rgba(37,99,235,.045)', cursor: 'pointer', fontWeight: 650, fontFamily: 'inherit', transition: 'border-color .18s ease, box-shadow .18s ease, transform .18s ease' };

export function PostFeed({ refreshKey, profileId, feedProfileId, scope = 'profile' }: PostFeedProps) {
  const [posts, setPosts] = useState<any[]>([]);
  const [sharedPagePreviews,setSharedPagePreviews]=useState<Record<string,SharedPagePreview>>({});
  const postPresence = useOnlinePresence(profileId, posts.map((post) => post.profile_id).filter((id): id is string => typeof id === 'string'));
  const [error, setError] = useState<string | null>(null);
  const [successPopup, setSuccessPopup] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [reportPostId, setReportPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('spam');
  const [reportReasonOpen, setReportReasonOpen] = useState(false);
  const [reportDetails, setReportDetails] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [tagMeSubmittingId, setTagMeSubmittingId] = useState<string | null>(null);
  const [existingTagPostId, setExistingTagPostId] = useState<string | null>(null);
  const [existingTagFriends, setExistingTagFriends] = useState<any[]>([]);
  const [existingTagEveryone, setExistingTagEveryone] = useState<any[]>([]);
  const [existingTagScope, setExistingTagScope] = useState<'friends' | 'everyone'>('friends');
  const [existingTaggedIds, setExistingTaggedIds] = useState<string[]>([]);
  const [existingTagLoading, setExistingTagLoading] = useState(false);
  const [existingTagSubmitting, setExistingTagSubmitting] = useState(false);
  const [expandedTaggedPosts, setExpandedTaggedPosts] = useState<Record<string, boolean>>({});
  const [openReactionId, setOpenReactionId] = useState<string | null>(null);
  const [reactionCounts, setReactionCounts] = useState<Record<string, Record<string, number>>>({});
  const [myReactions, setMyReactions] = useState<Record<string, ReactionName | null>>({});
  const [comments, setComments] = useState<Record<string, CommentRow[]>>({});
  const [commentText, setCommentText] = useState<Record<string, string>>({});
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [replyToCommentId, setReplyToCommentId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyMention, setReplyMention] = useState<string | null>(null);
  const [expandedReplyThreads, setExpandedReplyThreads] = useState<Record<string, boolean>>({});
  const [openCommentMenuId, setOpenCommentMenuId] = useState<string | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState('');
  const [commentReactionCounts, setCommentReactionCounts] = useState<Record<string, Record<string, number>>>({});
  const [myCommentReactions, setMyCommentReactions] = useState<Record<string, CommentReactionName | null>>({});
  const [openCommentReactionId, setOpenCommentReactionId] = useState<string | null>(null);
  const [showMoreCommentReactions, setShowMoreCommentReactions] = useState<Record<string, boolean>>({});
  const [lightboxMedia, setLightboxMedia] = useState<LightboxMedia | null>(null);
  const reactionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const commentReactionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const loadInteractions = async (items: any[]) => {
    if (!items.length) return;
    const ids = items.map((post) => post.id);
    const [{ data: reactionRows, error: reactionError }, { data: commentRows, error: commentError }] = await Promise.all([
      supabase.from('post_reactions').select('post_id, profile_id, reaction').in('post_id', ids),
      supabase.from('post_comments').select('id, post_id, profile_id, parent_comment_id, content, created_at, updated_at, profiles(id, username, display_name, avatar_url)').in('post_id', ids).order('created_at', { ascending: true }),
    ]);
    if (reactionError) return setError(reactionError.message);
    if (commentError) return setError(commentError.message);
    const counts: Record<string, Record<string, number>> = {};
    const mine: Record<string, ReactionName | null> = {};
    const grouped: Record<string, CommentRow[]> = {};
    (reactionRows ?? []).forEach((row: any) => {
      counts[row.post_id] ??= {};
      counts[row.post_id][row.reaction] = (counts[row.post_id][row.reaction] ?? 0) + 1;
      if (row.profile_id === profileId) mine[row.post_id] = row.reaction as ReactionName;
    });
    (commentRows ?? []).forEach((row: any) => { const normalized = row as CommentRow; grouped[normalized.post_id] ??= []; grouped[normalized.post_id].push(normalized); });
    setReactionCounts(counts); setMyReactions(mine); setComments(grouped);

    const commentIds = (commentRows ?? []).map((row: any) => row.id);
    if (!commentIds.length) { setCommentReactionCounts({}); setMyCommentReactions({}); return; }
    const { data: commentReactionRows, error: commentReactionError } = await supabase.from('comment_reactions').select('comment_id, profile_id, reaction').in('comment_id', commentIds);
    if (commentReactionError) return setError(commentReactionError.message);
    const commentCounts: Record<string, Record<string, number>> = {};
    const commentMine: Record<string, CommentReactionName | null> = {};
    (commentReactionRows ?? []).forEach((row: any) => {
      commentCounts[row.comment_id] ??= {};
      commentCounts[row.comment_id][row.reaction] = (commentCounts[row.comment_id][row.reaction] ?? 0) + 1;
      if (row.profile_id === profileId) commentMine[row.comment_id] = row.reaction as CommentReactionName;
    });
    setCommentReactionCounts(commentCounts); setMyCommentReactions(commentMine);
  };

  const loadPosts = async () => {
    const targetProfileId = scope === 'profile' ? (feedProfileId ?? profileId) : undefined;
    const [{ data, error: loadError }, { data: hiddenRows, error: hiddenError }] = await Promise.all([
      listPosts(targetProfileId, scope),
      supabase.from('hidden_posts').select('post_id').eq('profile_id', profileId),
    ]);
    if (loadError) { setError(loadError.message); return; }
    const hiddenTableNotReady = hiddenError && (hiddenError.code === '42P01' || hiddenError.code === 'PGRST205');
    if (hiddenError && !hiddenTableNotReady) { setError(hiddenError.message); return; }
    // Keep the feed usable on Preview while the separately approved schema migration is pending.
    const hiddenIds = new Set((hiddenRows ?? []).map((row: { post_id: string }) => row.post_id));
    const items = (data ?? []).filter((post: any) => !hiddenIds.has(post.id));
    setPosts(items);
    await loadInteractions(items);
  };

  useEffect(() => { void loadPosts(); }, [refreshKey, profileId, feedProfileId, scope]);
  useEffect(()=>{
    let active=true;
    const links=posts.map(post=>typeof post.content==='string'?findSharedPageLink(post.content):null).filter((link):link is NonNullable<ReturnType<typeof findSharedPageLink>>=>!!link);
    const keys=[...new Set(links.map(link=>link.key))];
    if(!keys.length){setSharedPagePreviews({});return()=>{active=false};}
    void (async()=>{
      const [bySlug,byId]=await Promise.all([
        supabase.from('pages').select('id,name,slug,category,profile_photo_url,cover_photo_url').in('slug',keys).eq('is_active',true),
        supabase.from('pages').select('id,name,slug,category,profile_photo_url,cover_photo_url').in('id',keys).eq('is_active',true),
      ]);
      if(!active)return;
      const map:Record<string,SharedPagePreview>={};
      for(const page of [...(bySlug.data??[]),...(byId.data??[])] as SharedPagePreview[]){map[page.slug||page.id]=page;map[page.id]=page;}
      setSharedPagePreviews(map);
    })();
    return()=>{active=false};
  },[posts]);
  useEffect(() => {
    if (!successPopup) return;
    const timeoutId = window.setTimeout(() => setSuccessPopup(null), 4000);
    return () => window.clearTimeout(timeoutId);
  }, [successPopup]);
  useEffect(() => {
    const close = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (!Object.values(reactionRefs.current).some((node) => node?.contains(target))) setOpenReactionId(null);
      if (!Object.values(commentReactionRefs.current).some((node) => node?.contains(target))) setOpenCommentReactionId(null);
    };
    document.addEventListener('mousedown', close); document.addEventListener('touchstart', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('touchstart', close); };
  }, []);
  useEffect(() => {
    if (!lightboxMedia) return;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setLightboxMedia(null); };
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', onKeyDown); };
  }, [lightboxMedia]);

  const startEdit = (post: any) => { setEditingId(post.id); setEditContent(post.content ?? ''); setOpenMenuId(null); };
  const saveEdit = async (postId: string) => { const { error: e } = await updatePost(postId, editContent); if (e) return setError(e.message); setEditingId(null); setEditContent(''); await loadPosts(); };
  const removePost = async (postId: string) => { const { error: e } = await deletePost(postId); if (e) return setError(e.message); setOpenMenuId(null); await loadPosts(); };
  const changePrivacy = async (postId: string, privacy: PostPrivacy) => { const { error: e } = await updatePostPrivacy(postId, privacy); if (e) return setError(e.message); setOpenMenuId(null); await loadPosts(); };
  const hidePost = async (post: any) => {
    const { error: e } = await supabase.from('hidden_posts').insert({ profile_id: profileId, post_id: post.id });
    if (e) return setError(e.message);
    setOpenMenuId(null);
    setPosts((current) => current.filter((item) => item.id !== post.id));
  };
  const openExistingPostTagPicker = async (postId: string) => {
    if (existingTagLoading) return;
    setExistingTagLoading(true); setError(null); setOpenMenuId(null);
    const [{ data: friendRows, error: friendError }, { data: everyoneRows, error: everyoneError }] = await Promise.all([
      supabase.rpc('get_tag_eligible_profiles'),
      supabase.rpc('get_post_tag_everyone_profiles'),
    ]);
    setExistingTagLoading(false);
    if (friendError || everyoneError) return setError(friendError?.message ?? everyoneError?.message ?? 'Could not load people to tag.');
    setExistingTagFriends(friendRows ?? []); setExistingTagEveryone(everyoneRows ?? []);
    setExistingTagScope('friends'); setExistingTaggedIds([]); setExistingTagPostId(postId);
  };
  const sendExistingPostTagRequests = async () => {
    if (!existingTagPostId || !existingTaggedIds.length || existingTagSubmitting) return;
    setExistingTagSubmitting(true); setError(null);
    const { error: tagError } = await supabase.rpc('request_post_tags', { p_post_id: existingTagPostId, p_tagged_profile_ids: existingTaggedIds });
    setExistingTagSubmitting(false);
    if (tagError) return setError(tagError.message);
    setExistingTagPostId(null); setExistingTaggedIds([]);
    setSuccessPopup('Tag requests sent. People will appear on the post after they accept.');
    await loadPosts();
  };
  const requestTagMe = async (post: any) => {
    if (tagMeSubmittingId) return;
    setTagMeSubmittingId(post.id); setError(null);
    const { error: requestError } = await supabase.rpc('request_post_timeline_tag', { p_post_id: post.id });
    setTagMeSubmittingId(null); setOpenMenuId(null);
    if (requestError) return setError(requestError.message);
    setError('Tag Me request sent to the post owner. It will appear on your timeline only after approval.');
  };
  const submitPostReport = async () => {
    if (!reportPostId || reportSubmitting) return;
    setReportSubmitting(true);
    setReportError(null);
    try {
      const { error: e } = await supabase.from('post_reports').insert({
        post_id: reportPostId,
        reporter_id: profileId,
        reason: reportReason,
        details: reportDetails.trim() || null,
      });
      if (e) {
        if (e.code === '23505') setReportError('You have already reported this post.');
        else if (e.code === '42P01' || e.code === 'PGRST205' || /post_reports|schema cache/i.test(e.message)) {
          setReportError('Post reporting is not enabled on the database yet. Your report was not submitted.');
        } else setReportError('Could not submit your report: ' + e.message);
        return;
      }
      setReportPostId(null);
      setReportReasonOpen(false);
      setReportReason('spam');
      setReportDetails('');
      setOpenMenuId(null);
      setSuccessPopup('Report submitted. Thank you for helping keep Work Social safe.');
    } catch (error) {
      setReportError(error instanceof Error ? 'Could not submit your report: ' + error.message : 'Could not submit your report. Please try again.');
    } finally {
      setReportSubmitting(false);
    }
  };
  const react = async (postId: string, reaction: ReactionName) => {
    const current = myReactions[postId];
    const result = current === reaction
      ? await supabase.from('post_reactions').delete().eq('post_id', postId).eq('profile_id', profileId)
      : await supabase.from('post_reactions').upsert({ post_id: postId, profile_id: profileId, reaction }, { onConflict: 'post_id,profile_id' });
    if (result.error) return setError(result.error.message); setOpenReactionId(null); await loadPosts();
  };

  const addComment = async (postId: string, parentCommentId: string | null = null) => {
    const rawContent = parentCommentId ? replyText : commentText[postId] ?? '';
    const content = (parentCommentId && replyMention ? '@' + replyMention + ' ' + rawContent : rawContent).trim();
    if (!content) return;
    const { data, error: e } = await supabase.from('post_comments').insert({ post_id: postId, profile_id: profileId, parent_comment_id: parentCommentId, content }).select('id, post_id, profile_id, parent_comment_id, content, created_at, updated_at, profiles(id, username, display_name, avatar_url)').single();
    if (e) return setError(e.message);
    if (parentCommentId) { setReplyText(''); setReplyMention(null); setReplyToCommentId(null); } else setCommentText((current) => ({ ...current, [postId]: '' }));
    if (data) setComments((current) => ({ ...current, [postId]: [...(current[postId] ?? []), data as CommentRow] }));
  };

  const saveCommentEdit = async (commentId: string) => {
    const content = editingCommentText.trim(); if (!content) return;
    const { data, error: e } = await supabase.from('post_comments').update({ content }).eq('id', commentId).select('id, post_id, profile_id, parent_comment_id, content, created_at, updated_at, profiles(id, username, display_name, avatar_url)').single();
    if (e) return setError(e.message);
    if (data) setComments((current) => Object.fromEntries(Object.entries(current).map(([postId, rows]) => [postId, rows.map((row) => row.id === commentId ? data as CommentRow : row)])));
    setEditingCommentId(null); setEditingCommentText(''); setOpenCommentMenuId(null);
  };

  const deleteComment = async (commentId: string) => {
    if (!window.confirm('Delete this comment?')) return;
    const { error: e } = await supabase.from('post_comments').delete().eq('id', commentId);
    if (e) return setError(e.message);
    setComments((current) => Object.fromEntries(Object.entries(current).map(([postId, rows]) => [postId, rows.filter((row) => row.id !== commentId && row.parent_comment_id !== commentId)])));
    setOpenCommentMenuId(null);
  };

  const reactToComment = async (commentId: string, reaction: CommentReactionName) => {
    const current = myCommentReactions[commentId];
    const result = current === reaction
      ? await supabase.from('comment_reactions').delete().eq('comment_id', commentId).eq('profile_id', profileId)
      : await supabase.from('comment_reactions').upsert({ comment_id: commentId, profile_id: profileId, reaction }, { onConflict: 'comment_id,profile_id' });
    if (result.error) return setError(result.error.message);
    setOpenCommentReactionId(null);
    await loadPosts();
  };

  const openMedia = (type: 'image' | 'video', url: string, alt?: string) => {
    if (!url) return;
    setOpenMenuId(null);
    setLightboxMedia({ type, url, alt });
  };

  const getThreadRootId = (row: CommentRow, rows: CommentRow[]) => {
    const byId = new Map<string, CommentRow>(rows.map((item): [string, CommentRow] => [item.id, item]));
    let current = row;
    const visited = new Set<string>();
    while (current.parent_comment_id && !visited.has(current.id)) {
      visited.add(current.id);
      const parent = byId.get(current.parent_comment_id);
      if (!parent) break;
      current = parent;
    }
    return current.id;
  };

  const renderComment = (comment: CommentRow, allComments: CommentRow[], depth = 0): JSX.Element => {
    const rootId = getThreadRootId(comment, allComments);
    const children = depth === 0 ? allComments.filter((row) => row.id !== comment.id && getThreadRootId(row, allComments) === comment.id) : [];
    const visibleChildren = expandedReplyThreads[comment.id] ? children : children.slice(0, 2);
    const profile = commentProfile(comment);
    const isOwner = comment.profile_id === profileId;
    const isEditing = editingCommentId === comment.id;
    const counts = commentReactionCounts[comment.id] ?? {};
    const myReaction = myCommentReactions[comment.id];
    const totalReactions = Object.values(counts).reduce((sum, value) => sum + value, 0);
    return <div key={comment.id} className={depth ? 'ws-home-comment ws-home-comment-reply' : 'ws-home-comment'} style={{ marginTop: depth ? 9 : 12, marginLeft: depth ? 14 : 0, paddingLeft: depth ? 10 : 0, borderLeft: depth ? '2px solid #DBEAFE' : undefined, minWidth: 0, width: '100%', boxSizing: 'border-box' }}>
      <div className="ws-home-comment-row" style={{ display: 'flex', alignItems: 'flex-start', gap: 8, minWidth: 0 }}>
        {profile?.id ? <button type="button" onClick={() => navigate('/profile/' + encodeURIComponent(profile.id))} aria-label={'Open profile of ' + (profile.display_name ?? 'User')} style={{flexShrink:0,padding:0,border:0,borderRadius:'50%',background:'transparent',cursor:'pointer'}}>{profile.avatar_url ? <img src={profile.avatar_url} alt="" width={28} height={28} style={{borderRadius:'50%',objectFit:'cover'}}/> : <span aria-hidden="true" style={{width:28,height:28,borderRadius:'50%',display:'grid',placeItems:'center',background:'#F8F9FA'}}>👤</span>}</button> : <div aria-hidden="true" style={{width:28,height:28,borderRadius:'50%',display:'grid',placeItems:'center',background:'#F8F9FA'}}>👤</div>}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>{profile?.id ? <button type="button" onClick={() => navigate('/profile/' + encodeURIComponent(profile.id))} style={{padding:0,border:0,background:'transparent',color:'#111827',font:'inherit',fontSize:12,fontWeight:800,textAlign:'left',cursor:'pointer',minWidth:0,overflowWrap:'anywhere'}}>{profile.display_name ?? 'User'}</button> : <strong style={{ fontSize: 12, minWidth: 0, overflowWrap: 'anywhere' }}>User</strong>}<small style={{ opacity: .5, whiteSpace: 'normal', overflowWrap: 'anywhere', fontSize: 10 }}>{new Date(comment.created_at).toLocaleString()}</small><div style={{ marginLeft: 'auto', position: 'relative', flexShrink: 0 }}>
            <button type="button" aria-label="Comment options" onClick={() => setOpenCommentMenuId(openCommentMenuId === comment.id ? null : comment.id)} style={{ ...softButton, width: 26, height: 26, padding: 0, fontSize: 14 }}>⋯</button>
            {openCommentMenuId === comment.id && isOwner && <div role="menu" style={{ position: 'absolute', right: 0, top: 30, zIndex: 6, maxHeight: 'min(280px, calc(100dvh - 96px))', overflowY: 'auto', padding: 6, display: 'grid', gap: 3, background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 10, boxShadow: '0 4px 12px rgba(17,24,39,.08)' }}><button type="button" onClick={() => { setEditingCommentId(comment.id); setEditingCommentText(comment.content); setOpenCommentMenuId(null); }} style={{ ...softButton, border: 0, boxShadow: 'none', borderRadius: 7, padding: '5px 9px', fontSize: 11 }}>Edit</button><button type="button" className="ws-destructive-action" onClick={() => void deleteComment(comment.id)} style={{ ...softButton, border: 0, boxShadow: 'none', borderRadius: 7, padding: '5px 9px', fontSize: 11 }}>Delete</button></div>}
          </div></div>
          {isEditing ? <div style={{ display: 'flex', gap: 6, marginTop: 4, minWidth: 0 }}><input value={editingCommentText} onChange={(event) => setEditingCommentText(event.target.value)} onFocus={(event) => event.currentTarget.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' })} autoFocus style={{ flex: 1, minWidth: 0, border: '1px solid #E5E7EB', borderRadius: 10, padding: '6px 8px', fontSize: 12, outline: 'none', boxSizing: 'border-box', scrollMarginBottom: '120px' }} /><button type="button" onClick={() => void saveCommentEdit(comment.id)} style={{ ...softButton, padding: '5px 9px', fontSize: 11 }}>Save</button><button type="button" onClick={() => { setEditingCommentId(null); setEditingCommentText(''); }} style={{ ...softButton, padding: '5px 9px', fontSize: 11 }}>Cancel</button></div> : <div style={{ marginTop: 2, overflowWrap: 'anywhere', lineHeight: 1.35, fontSize: 12 }}>{comment.content.split(/(@[A-Za-z0-9_]+)/g).map((part, index) => { const username = part.startsWith('@') ? part.slice(1).toLowerCase() : ''; const match = username ? allComments.find((row) => commentProfile(row)?.username?.toLowerCase() === username) : null; const mentioned = match ? commentProfile(match) : null; return mentioned?.id ? <button key={index} type="button" onClick={() => navigate('/profile/' + encodeURIComponent(mentioned.id))} style={{ display: 'inline', padding: 0, border: 0, background: 'transparent', color: '#2563EB', font: 'inherit', fontWeight: 700, cursor: 'pointer' }}>{'@' + (mentioned.display_name ?? mentioned.username ?? username)}</button> : username ? <strong key={index} style={{ color: '#2563EB' }}>{part}</strong> : <span key={index}>{part}</span>; })}</div>}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 4 }}>
            <div ref={(node) => { commentReactionRefs.current[comment.id] = node; }} style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', minWidth: 0 }}>
              <button type="button" aria-expanded={openCommentReactionId === comment.id} onClick={() => setOpenCommentReactionId(openCommentReactionId === comment.id ? null : comment.id)} style={{ border: 0, padding: '3px 5px', borderRadius: 7, background: 'transparent', color: myReaction ? '#5145A5' : '#687493', font: 'inherit', fontSize: 10, fontWeight: 750, cursor: 'pointer' }}>{myReaction ? commentReactionEmoji[myReaction] : '♡'} React</button>
              {totalReactions > 0 && <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#687493' }}>
                {(showMoreCommentReactions[comment.id] ? commentReactionOptions.filter((item) => counts[item.value]) : commentReactionOptions.filter((item) => counts[item.value]).slice(0, 3)).map((item) => <span key={item.value} title={item.label} style={{ whiteSpace: 'nowrap' }}>{item.emoji} {counts[item.value]}</span>)}
                {commentReactionOptions.filter((item) => counts[item.value]).length > 3 && <button type="button" onClick={() => setShowMoreCommentReactions((current) => ({ ...current, [comment.id]: !current[comment.id] }))} style={{ border: 0, padding: '2px 4px', background: 'transparent', color: '#2563EB', font: 'inherit', fontSize: 10, fontWeight: 750, cursor: 'pointer' }}>{showMoreCommentReactions[comment.id] ? 'Less' : 'More'}</button>}
                <span style={{ color: '#8A91A4' }}>{totalReactions > 99 ? '99+' : totalReactions}</span>
              </div>}
              {openCommentReactionId === comment.id && <div role="group" aria-label="Comment reactions" style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'nowrap', overflowX: 'auto', maxWidth: '100%', padding: '2px 0 4px', scrollbarWidth: 'thin' }}>{commentReactionOptions.map((item) => <button key={item.value} type="button" aria-label={item.label} title={item.label} onClick={() => void reactToComment(comment.id, item.value)} style={{ flex: '0 0 auto', width: 30, height: 30, border: myReaction === item.value ? '1px solid #C7D2FE' : '1px solid transparent', borderRadius: 8, background: myReaction === item.value ? '#EEF2FF' : 'transparent', fontSize: 17, cursor: 'pointer' }}>{item.emoji}</button>)}</div>}
            </div>
            <button type="button" onClick={() => { setReplyToCommentId(rootId); const target = commentProfile(comment); setReplyMention(target?.id !== profileId && target?.username ? target.username : null); setReplyText(''); }} style={{ display:'inline-flex',alignItems:'center',gap:5,minHeight:27,padding:'0 10px',border:'1px solid #E5DDFB',borderRadius:999,background:'linear-gradient(135deg,#F4F0FF,#EEF5FF)',color:'#6753B5',fontSize:10,fontWeight:850,letterSpacing:'.01em',boxShadow:'0 2px 6px rgba(103,83,181,.07)',cursor:'pointer' }}>↩ Reply</button>
          </div>
          {depth === 0 && replyToCommentId === comment.id && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 7, minWidth: 0, width: '100%' }}>{replyMention && <span style={{display:'inline-flex',alignItems:'center',gap:5,alignSelf:'center',padding:'6px 8px',borderRadius:999,background:'#EFF6FF',color:'#2563EB',fontSize:12,fontWeight:800,whiteSpace:'nowrap'}}>@{replyMention}<button type="button" aria-label="Remove reply mention" onClick={()=>setReplyMention(null)} style={{border:0,padding:0,background:'transparent',color:'#1D4ED8',fontSize:15,lineHeight:1,cursor:'pointer'}}>×</button></span>}<input value={replyText} onChange={(event) => setReplyText(event.target.value)} onFocus={(event) => event.currentTarget.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' })} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void addComment(comment.post_id, comment.id); } }} placeholder="Write a reply..." style={{ flex: '1 1 150px', minWidth: 0, minHeight: 42, border: '1px solid #D1D5DB', borderRadius: 12, padding: '9px 11px', fontSize: 13, boxSizing: 'border-box', background: '#FFFFFF', scrollMarginBottom: '120px' }} /><button type="button" onClick={() => void addComment(comment.post_id, comment.id)} style={{ minHeight:36,padding:'0 15px',border:0,borderRadius:11,background:'linear-gradient(135deg,#7562D8 0%,#4F83D9 100%)',color:'#FFFFFF',fontSize:11,fontWeight:850,letterSpacing:'.01em',boxShadow:'0 4px 10px rgba(91,105,190,.22)',cursor:'pointer',flexShrink:0 }}>{replyText.trim() ? 'Send reply' : 'Reply'}</button><button type="button" onClick={() => { setReplyToCommentId(null); setReplyText(''); setReplyMention(null); }} style={{ minHeight:36,padding:'0 12px',border:'1px solid #E8E5EF',borderRadius:11,background:'#FFFFFF',color:'#77718A',fontSize:11,fontWeight:750,cursor:'pointer',flexShrink:0 }}>Cancel</button></div>}
          {depth === 0 && children.length > 0 && <div style={{ marginTop: 5, minWidth: 0, width: '100%' }}>{visibleChildren.map((child) => renderComment(child, allComments, 1))}{children.length > 2 && <button type="button" onClick={() => setExpandedReplyThreads((current) => ({ ...current, [comment.id]: !current[comment.id] }))} style={{ ...softButton, marginTop: 5, marginLeft: 12, padding: '6px 10px', fontSize: 11, color: '#2563EB' }}>{expandedReplyThreads[comment.id] ? 'Hide replies' : 'See ' + (children.length - 2) + ' more replies'}</button>}</div>}
          {null}
        </div>
      </div>
    </div>;
  };

  return <section className="ws-post-feed" style={{ minWidth: 0 }}><style>{`
    .ws-post-feed{--ws-post-blue:#2563EB;--ws-post-cyan:#00B8D9;--ws-post-line:rgba(148,183,220,.32)}
    .ws-post-feed article{border:1px solid var(--ws-post-line)!important;border-radius:20px!important;background:linear-gradient(150deg,rgba(255,255,255,.98),rgba(243,249,255,.94) 62%,rgba(239,253,255,.86))!important;box-shadow:0 13px 32px rgba(37,99,235,.075),0 2px 8px rgba(15,23,42,.035),inset 0 1px 0 #fff!important;backdrop-filter:blur(13px);-webkit-backdrop-filter:blur(13px);transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease,filter .16s ease;-webkit-tap-highlight-color:transparent}
    .ws-post-feed article:active{transform:scale(.992) translateY(1px);border-color:rgba(37,99,235,.48)!important;box-shadow:inset 0 2px 8px rgba(37,99,235,.09),0 0 0 2px rgba(0,229,255,.10),0 7px 18px rgba(37,99,235,.11)!important}
    .ws-post-feed article>header{border-bottom-color:rgba(148,183,220,.28)!important}
    .ws-post-feed article>footer{border-top-color:rgba(148,183,220,.28)!important}
    .ws-post-feed article>footer>div[style*="background: rgb(248, 249, 250)"],.ws-post-feed article>footer>div[style*="background: rgb(249, 250, 251)"]{background:linear-gradient(145deg,rgba(255,255,255,.86),rgba(239,248,255,.82))!important;border-color:rgba(148,183,220,.28)!important;box-shadow:inset 0 1px 0 #fff,0 5px 14px rgba(37,99,235,.035)!important}
    .ws-post-feed button:not([style*="background: rgb(220, 38, 38)"]){-webkit-tap-highlight-color:transparent}
    .ws-post-feed button:active:not([style*="background: rgb(220, 38, 38)"]){filter:saturate(1.08)}
    .ws-post-feed [role="menu"],.ws-post-feed [role="listbox"],.ws-post-feed [role="group"][aria-label*="reaction"],.ws-post-feed [role="group"][aria-label="Reactions"]{border:1px solid rgba(148,183,220,.38)!important;border-radius:16px!important;background:linear-gradient(145deg,rgba(255,255,255,.98),rgba(239,248,255,.96))!important;box-shadow:0 16px 36px rgba(37,99,235,.14),0 3px 10px rgba(15,23,42,.06),inset 0 1px 0 #fff!important;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}
    .ws-post-feed [role="group"][aria-label="Reactions"],.ws-post-feed [role="group"][aria-label="Comment reactions"]{padding:8px!important;gap:6px!important}
    .ws-post-feed [role="group"][aria-label="Reactions"] button,.ws-post-feed [role="group"][aria-label="Comment reactions"] button{width:36px;height:36px;display:grid;place-items:center;border-radius:11px!important;transition:transform .14s ease,background .14s ease}
    .ws-post-feed [role="group"][aria-label="Reactions"] button:active,.ws-post-feed [role="group"][aria-label="Comment reactions"] button:active{transform:scale(1.18);background:#EFF6FF!important}
    .ws-post-feed [role="dialog"]{background:rgba(17,32,54,.38)!important;backdrop-filter:blur(10px)!important;-webkit-backdrop-filter:blur(10px)!important}
    .ws-post-feed [role="dialog"]>div:not([style*="max-width: 1400px"]){border:1px solid rgba(148,183,220,.42)!important;border-radius:22px!important;background:linear-gradient(150deg,rgba(255,255,255,.99),rgba(242,249,255,.97) 68%,rgba(236,254,255,.94))!important;box-shadow:0 24px 64px rgba(15,35,65,.22),inset 0 1px 0 #fff!important}
    .ws-post-feed [role="dialog"] input:not([type="checkbox"]),.ws-post-feed [role="dialog"] textarea,.ws-post-feed input:not([type="checkbox"]),.ws-post-feed textarea{border-color:rgba(148,183,220,.45)!important;border-radius:12px!important;background:rgba(255,255,255,.92)!important;box-shadow:inset 0 1px 2px rgba(15,23,42,.025),0 3px 10px rgba(37,99,235,.035)!important}
    .ws-post-feed [role="dialog"] button[aria-haspopup="listbox"]{border-color:rgba(148,183,220,.45)!important;border-radius:13px!important;background:linear-gradient(145deg,#fff,#F2F8FF)!important;box-shadow:0 5px 14px rgba(37,99,235,.06)!important}
    .ws-post-feed [role="dialog"] button[role="option"]{border-radius:10px!important}
    .ws-post-feed [role="dialog"] button[role="option"][aria-selected="true"]{background:#EFF6FF!important;color:#1D4ED8!important}
    .ws-post-feed [role="dialog"] label:has(input[type="checkbox"]){border-bottom-color:rgba(148,183,220,.20)!important}
    .ws-post-feed [role="dialog"] input[type="checkbox"]{accent-color:#2563EB}
    .ws-post-feed [role="dialog"] button:not(.ws-destructive-action){transition:transform .15s ease,box-shadow .15s ease,border-color .15s ease}
    .ws-post-feed [role="dialog"] button:active:not(.ws-destructive-action){transform:scale(.975)}
    .ws-post-feed [role="dialog"] button.ws-destructive-action{color:#B91C1C!important}
    .ws-post-feed article footer input{min-height:42px!important}
    /* Home comments: conversation surface, not a flat nested grey box. */
    main.ws-home-page .ws-home-comments-panel{position:relative;isolation:isolate;border-color:#E6E0F6!important;background:linear-gradient(145deg,#FFFFFF 0%,#FAF8FF 58%,#F1F7FF 100%)!important;box-shadow:inset 0 1px 0 #fff,0 9px 22px rgba(91,75,150,.06)!important}
    main.ws-home-page .ws-home-comments-header{border-bottom-color:#EAE5F6!important}
    main.ws-home-page .ws-home-comment{padding:0 0 10px;border-bottom:1px solid rgba(225,220,242,.72)}
    main.ws-home-page .ws-home-comment:last-child{border-bottom:0;padding-bottom:0}
    main.ws-home-page .ws-home-comment-row>button:first-child{padding:2px!important;border-radius:50%!important;background:linear-gradient(145deg,#EDE8FF,#E5F1FF)!important;box-shadow:0 0 0 3px rgba(229,223,248,.72),0 3px 8px rgba(91,75,150,.08)!important}
    main.ws-home-page .ws-home-comment-row>button:first-child img{width:34px!important;height:34px!important;border-radius:50%!important}
    main.ws-home-page .ws-home-comment-row>div{min-width:0}
    main.ws-home-page .ws-home-comment-row>div>div:nth-child(2){line-height:1.55!important;color:#38334B!important;font-size:13px!important}
    main.ws-home-page .ws-home-comment-row button[aria-label="Comment options"]{width:30px!important;height:30px!important;border-radius:10px!important;background:linear-gradient(145deg,#fff,#F1EEFC)!important;border-color:#E7E1F5!important}
    main.ws-home-page .ws-home-comment button[aria-haspopup="true"]{min-height:28px;border-radius:999px!important;background:#F0ECFC!important;border-color:#E5DFF7!important;color:#6855A9!important}
    main.ws-home-page .ws-home-comment button:not([aria-label="Comment options"]){-webkit-tap-highlight-color:transparent}
    main.ws-home-page .ws-home-comments-list{max-height:none!important;height:auto!important;overflow:visible!important;overscroll-behavior:auto;scrollbar-width:auto;padding:2px 0 14px!important;scroll-margin-bottom:180px;box-sizing:border-box}
    main.ws-home-page .ws-home-comment-reply{border-left-color:#B9A9EA!important}
    main.ws-home-page .ws-home-comments-empty{border:1px dashed #DDD5F0;border-radius:15px;background:rgba(255,255,255,.62);margin-top:12px}
    main.ws-home-page .ws-home-post-composer{border-color:#DED7F1!important;background:linear-gradient(120deg,#F5F1FF,#EEF6FF)!important;box-shadow:inset 0 1px 0 #fff,0 5px 14px rgba(91,75,150,.045)!important}
    main.ws-home-page .ws-home-post-composer{scroll-margin-bottom:calc(120px + env(safe-area-inset-bottom))}
    main.ws-home-page .ws-home-post-composer:focus-within{border-color:#B7A7E8!important;box-shadow:0 0 0 3px rgba(167,139,250,.12),inset 0 1px 0 #fff!important}
    main.ws-home-page .ws-home-post-composer button{border:0!important;background:linear-gradient(120deg,#7965C9,#6599DF)!important;color:#fff!important;box-shadow:0 4px 10px rgba(105,83,181,.20)!important}
    @media(max-width:560px){main.ws-home-page .ws-home-comments-panel{padding:11px!important;border-radius:17px!important;margin-bottom:18px!important}main.ws-home-page .ws-home-comments-list{max-height:none!important;height:auto!important;overflow:visible!important;padding-bottom:14px!important;scroll-margin-bottom:190px}main.ws-home-page .ws-home-comment{padding-bottom:9px}main.ws-home-page .ws-home-comment-reply{margin-left:8px!important;padding-left:8px!important}}
    .ws-post-feed [role="menu"] button[role="menuitem"]{border-radius:11px!important;transition:background .14s ease,transform .14s ease!important}
    .ws-post-feed [role="menu"] button[role="menuitem"]:hover{background:linear-gradient(120deg,#EFF6FF,#ECFEFF)!important;color:#1D4ED8!important}
    .ws-post-feed [role="menu"] button[role="menuitem"][aria-checked="true"]{background:#EFF6FF!important;color:#1D4ED8!important}
    .ws-post-feed [role="menu"] button[role="menuitem"].ws-destructive-action{background:rgba(254,242,242,.72)!important;color:#B91C1C!important}
    .ws-post-feed article footer>div[style*="background: rgb(248, 249, 250)"]{border-color:rgba(148,183,220,.28)!important;background:linear-gradient(145deg,rgba(255,255,255,.90),rgba(239,248,255,.82))!important}
    .ws-post-feed article footer>div[style*="padding: 11px"]{border-color:rgba(148,183,220,.30)!important;border-radius:16px!important;background:linear-gradient(145deg,rgba(255,255,255,.92),rgba(240,248,255,.86))!important;box-shadow:inset 0 1px 0 #fff,0 6px 16px rgba(37,99,235,.04)!important}
    .ws-post-feed article footer input:focus{outline:3px solid rgba(37,99,235,.11)!important;border-color:#93C5FD!important}
    .ws-post-feed article footer [style*="border-left: 2px solid"]{border-left-color:rgba(37,99,235,.25)!important}
    .ws-post-feed [role="dialog"] h2,.ws-post-feed [role="dialog"] h3{letter-spacing:-.025em}
    .ws-post-feed [role="dialog"] label{color:#36516F!important}
    .ws-post-feed [role="dialog"] button[aria-pressed="true"]{background:linear-gradient(120deg,#EFF6FF,#ECFEFF)!important;color:#1D4ED8!important;box-shadow:0 3px 10px rgba(37,99,235,.07)!important}

    .ws-post-feed article footer>div[style*="display: flex"][style*="padding: 5px"]{border-color:rgba(148,183,220,.32)!important;background:linear-gradient(145deg,rgba(255,255,255,.92),rgba(239,248,255,.86))!important;box-shadow:inset 0 1px 0 #fff,0 5px 14px rgba(37,99,235,.04)!important}
    @media(max-width:560px){.ws-post-feed article{padding:12px!important;border-radius:17px!important;margin-bottom:12px!important}.ws-post-feed [role="dialog"]>div:not([style*="max-width: 1400px"]){width:min(440px,calc(100vw - 24px))!important;padding:16px!important;border-radius:19px!important}.ws-post-feed [role="group"][aria-label="Reactions"],.ws-post-feed [role="group"][aria-label="Comment reactions"]{max-width:calc(100vw - 28px);flex-wrap:wrap}}
    @media(prefers-reduced-motion:reduce){.ws-post-feed article,.ws-post-feed [role="group"] button,.ws-post-feed [role="dialog"] button{transition:none!important}}
    /* Soft Colorful Premium 2027 — Home feed presentation only. */
    main.ws-home-page .ws-post-feed{--ws-post-blue:#6250B5;--ws-post-cyan:#6B9FE8;--ws-post-line:#E7E3F8}
    main.ws-home-page .ws-post-feed article{border-color:#E7E3F8!important;border-radius:19px!important;background:linear-gradient(145deg,#FFFFFF 0%,#FAF8FF 58%,#F4F8FF 100%)!important;box-shadow:0 11px 28px rgba(91,75,150,.075),0 2px 7px rgba(15,23,42,.025),inset 0 1px 0 #fff!important;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
    main.ws-home-page .ws-post-feed article:active{border-color:#C4B5FD!important;box-shadow:0 5px 15px rgba(91,75,150,.10),inset 0 1px 0 #fff!important}
    main.ws-home-page .ws-post-feed article>header{border-bottom-color:#EEEAF8!important}
    main.ws-home-page .ws-post-feed article>footer{border-top-color:#EEEAF8!important}
    main.ws-home-page .ws-post-feed article footer>div[style*="background: rgb(248, 249, 250)"],main.ws-home-page .ws-post-feed article footer>div[style*="background: rgb(249, 250, 251)"],main.ws-home-page .ws-post-feed article footer>div[style*="padding: 11px"]{border-color:#EAE6F7!important;background:linear-gradient(145deg,#FFFFFF,#F7F5FF)!important;box-shadow:inset 0 1px 0 #fff,0 4px 12px rgba(91,75,150,.035)!important}
    main.ws-home-page .ws-post-feed [role="menu"],main.ws-home-page .ws-post-feed [role="listbox"],main.ws-home-page .ws-post-feed [role="group"][aria-label*="reaction"],main.ws-home-page .ws-post-feed [role="group"][aria-label="Reactions"]{border-color:#E5DFF7!important;background:linear-gradient(145deg,#FFFFFF,#F7F5FF)!important;box-shadow:0 14px 32px rgba(91,75,150,.13),0 3px 9px rgba(15,23,42,.045),inset 0 1px 0 #fff!important}
    main.ws-home-page .ws-post-feed [role="menu"] button[role="menuitem"]:hover,main.ws-home-page .ws-post-feed [role="menu"] button[role="menuitem"][aria-checked="true"]{background:linear-gradient(120deg,#F1EDFF,#EFF6FF)!important;color:#57469A!important}
    main.ws-home-page .ws-post-feed [role="dialog"]>div:not([style*="max-width: 1400px"]){border-color:#E5DFF7!important;background:linear-gradient(150deg,#FFFFFF,#FAF8FF 72%,#F3F7FF)!important;box-shadow:0 22px 58px rgba(40,35,75,.18),inset 0 1px 0 #fff!important}
    main.ws-home-page .ws-post-feed article footer input:focus{outline:3px solid rgba(124,58,237,.10)!important;border-color:#A78BFA!important}
    main.ws-home-page .ws-post-feed article footer [style*="border-left: 2px solid"]{border-left-color:#C4B5FD!important}
    @media(max-width:560px){main.ws-home-page .ws-post-feed article{border-radius:17px!important}}
    /* Home feed cards: finish the visual language beyond the outer container. */
    main.ws-home-page .ws-post-feed article{position:relative;border:1px solid #E4DDF8!important;border-radius:21px!important;padding:15px!important;background:linear-gradient(150deg,#FFFFFF 0%,#FCFAFF 48%,#F1F7FF 100%)!important;box-shadow:0 13px 30px rgba(92,73,164,.095),0 3px 9px rgba(30,41,59,.035),inset 0 1px 0 #fff!important}
    main.ws-home-page .ws-post-feed article::before{content:"";position:absolute;top:0;left:16px;right:16px;height:3px;border-radius:0 0 8px 8px;background:linear-gradient(90deg,#A78BFA 0%,#8B7AE8 48%,#7CC5EE 100%);opacity:.9;pointer-events:none}
    main.ws-home-page .ws-post-feed article>header{padding:5px 1px 12px!important;border-bottom:1px solid #EEE9FA!important;gap:9px!important}
    main.ws-home-page .ws-post-feed article>header>button:first-child>span:first-child{padding:2px!important;background:linear-gradient(135deg,#C4B5FD,#93C5FD)!important;box-shadow:0 0 0 3px rgba(196,181,253,.15),0 4px 10px rgba(91,75,150,.10)!important}
    main.ws-home-page .ws-post-feed article>header>button:first-child strong{color:#282052!important;font-size:13px!important;font-weight:850!important}
    main.ws-home-page .ws-post-feed article>header>button:first-child small{color:#7B7890!important;opacity:1!important}
    main.ws-home-page .ws-post-feed article>header>span:not(:first-child){border:1px solid #E7DFFC!important;background:linear-gradient(120deg,#F4F0FF,#EFF7FF)!important;color:#6556A5!important}
    main.ws-home-page .ws-post-feed article>header>button[aria-label="Post options"]{border:1px solid #E7DFFC!important;border-radius:12px!important;background:linear-gradient(145deg,#FFFFFF,#F1EDFF)!important;color:#6857B4!important;box-shadow:0 4px 11px rgba(91,75,150,.07)!important}
    main.ws-home-page .ws-post-feed article>footer{margin-top:13px!important;padding-top:12px!important;border-top:1px solid #EEE9FA!important}
    main.ws-home-page .ws-post-feed article>footer>div:first-child button{min-height:35px!important;border:1px solid #E4DDF8!important;border-radius:12px!important;background:linear-gradient(120deg,#FFFFFF,#F2EEFF 60%,#EEF6FF)!important;color:#6250A8!important;box-shadow:0 4px 12px rgba(91,75,150,.07)!important;font-weight:800!important}
    main.ws-home-page .ws-post-feed article>footer>div:first-child button:active{transform:scale(.97)!important}
    /* Latest-comment preview and expanded thread surfaces. */
    main.ws-home-page .ws-post-feed article>footer>div[style*="padding: 9px"]{padding:11px!important;border:1px solid #E4DDF8!important;border-radius:16px!important;background:linear-gradient(115deg,#F8F4FF 0%,#F2F7FF 100%)!important;box-shadow:inset 0 1px 0 #fff,0 5px 14px rgba(91,75,150,.045)!important}
    main.ws-home-page .ws-post-feed article>footer>div[style*="padding: 9px"] strong{color:#40366E!important;font-weight:850!important}
    main.ws-home-page .ws-post-feed article>footer>div[style*="padding: 9px"] button{border:1px solid #DDD5F7!important;border-radius:10px!important;background:#FFFFFF!important;color:#6553B2!important;font-weight:800!important}
    main.ws-home-page .ws-post-feed article>footer>div[style*="padding: 11px"]{padding:12px!important;border:1px solid #DED7F5!important;border-radius:17px!important;background:linear-gradient(145deg,#FBF9FF,#F0F6FF)!important;box-shadow:inset 0 1px 0 #fff,0 6px 16px rgba(91,75,150,.05)!important}
    main.ws-home-page .ws-post-feed article>footer>div[style*="padding: 11px"]>div:first-child{border-bottom-color:#E4DDF5!important}
    main.ws-home-page .ws-post-feed article>footer>div[style*="padding: 11px"] strong{color:#342B61!important}
    /* Comment composer: visible, tactile, and still uses the existing input/actions. */
    main.ws-home-page .ws-post-feed article>footer>div[style*="padding: 5px"]{padding:5px!important;border:1px solid #DCD5F4!important;border-radius:16px!important;background:linear-gradient(110deg,#F7F3FF,#F0F7FF)!important;box-shadow:inset 0 1px 3px rgba(91,75,150,.045),0 4px 12px rgba(91,75,150,.045)!important}
    main.ws-home-page .ws-post-feed article>footer>div[style*="padding: 5px"] input{min-height:42px!important;border:0!important;border-radius:12px!important;background:rgba(255,255,255,.72)!important;color:#302A4F!important;box-shadow:none!important}
    main.ws-home-page .ws-post-feed article>footer>div[style*="padding: 5px"] input::placeholder{color:#8B87A2!important}
    main.ws-home-page .ws-post-feed article>footer>div[style*="padding: 5px"] button{min-height:38px!important;border:0!important;border-radius:12px!important;background:linear-gradient(135deg,#7862E5,#649BEA)!important;color:#fff!important;box-shadow:0 5px 12px rgba(104,83,198,.20)!important;font-weight:850!important}
    main.ws-home-page .ws-post-feed article>footer input:focus{outline:3px solid rgba(139,116,232,.16)!important;border-color:#A78BFA!important}
    main.ws-home-page .ws-post-feed article>footer [style*="border-left: 2px solid"]{border-left-color:#B9A8F2!important}
    @media(max-width:560px){main.ws-home-page .ws-post-feed article{padding:13px!important;border-radius:19px!important}main.ws-home-page .ws-post-feed article>footer>div[style*="padding: 11px"]{padding:10px!important}}

    /* Actual Home post-card composition: distinct author, content, media and engagement zones. */
    main.ws-home-page .ws-post-feed article.ws-home-post-card{
      position:relative!important;isolation:isolate!important;display:flex!important;flex-direction:column!important;gap:0!important;
      padding:0!important;margin:0 0 17px!important;overflow:hidden!important;border:1px solid #E5DFF8!important;border-radius:23px!important;
      background:linear-gradient(150deg,#FFFFFF 0%,#FCFAFF 52%,#F4F8FF 100%)!important;
      box-shadow:0 15px 34px rgba(83,67,151,.105),0 3px 9px rgba(25,35,65,.035),inset 0 1px 0 #fff!important;
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card::before{
      content:"";position:absolute;z-index:0;inset:0 0 auto;height:4px;
      background:linear-gradient(90deg,#A78BFA 0%,#8B75E8 38%,#72B5EE 72%,#8DDCCB 100%);
      pointer-events:none;
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-author{
      position:relative;z-index:1;display:flex!important;align-items:center!important;gap:10px!important;
      min-height:68px;padding:13px 14px 11px!important;margin:0!important;
      border:0!important;border-bottom:1px solid #F0ECFA!important;
      background:linear-gradient(105deg,rgba(247,243,255,.92),rgba(242,248,255,.82))!important;
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-author>button:first-child{gap:11px!important}
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-author>button:first-child>span:first-child{
      padding:3px!important;border:1px solid #DDD4FB!important;
      background:linear-gradient(145deg,#EDE7FF,#E4F2FF)!important;
      box-shadow:0 3px 10px rgba(108,87,186,.12)!important;
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-author>button:first-child img{width:43px!important;height:43px!important}
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-author>button[aria-label="Post options"]{
      width:36px!important;height:36px!important;border-radius:13px!important;background:#fff!important;border:1px solid #E7E1F6!important;
      box-shadow:0 4px 12px rgba(76,62,135,.07)!important
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-copy{
      position:relative;z-index:1;margin:0!important;padding:15px 16px 5px!important;
      color:#292544!important;font-size:14px!important;line-height:1.7!important;font-weight:470!important;
      letter-spacing:.002em;overflow-wrap:anywhere
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-copy button{font-weight:inherit}
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-media{
      position:relative;z-index:1;gap:7px!important;margin:12px 12px 0!important;padding:5px!important;
      border:1px solid #E8E3F6!important;border-radius:19px!important;
      background:linear-gradient(135deg,#F3EEFF,#EFF7FF 65%,#F0FBF8)!important;
      box-shadow:0 7px 18px rgba(75,62,132,.07),inset 0 1px 0 #fff!important;
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-media button,
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-media img,
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-media video{
      border-radius:14px!important
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-engagement{
      position:relative;z-index:1;margin:12px 13px 13px!important;padding:12px 0 0!important;
      border-top:1px solid #EDE8F7!important
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-engagement>div:first-child{
      display:flex!important;align-items:center!important;gap:9px!important
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-engagement>div:first-child>div:first-child{flex:1;min-width:0}
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-engagement>div:first-child>div:first-child>button{
      min-height:39px!important;padding:0 14px!important;border-radius:13px!important
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-engagement>div:first-child>button{
      min-height:39px!important;padding:0 15px!important;border-radius:13px!important
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-engagement>.ws-home-post-composer{
      display:flex!important;align-items:center!important;gap:8px!important;margin-top:12px!important;padding:6px!important;
      border:1px solid #E4DDF6!important;border-radius:16px!important;
      background:linear-gradient(110deg,#F6F2FF,#F0F7FF)!important;
      box-shadow:inset 0 1px 2px rgba(77,61,135,.045)!important
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-engagement>.ws-home-post-composer input{
      min-height:43px!important;padding:8px 12px!important;border:1px solid transparent!important;border-radius:12px!important;
      background:rgba(255,255,255,.88)!important;color:#302A4F!important;font-size:13px!important
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-engagement>.ws-home-post-composer button{
      min-height:40px!important;min-width:72px!important;border-radius:12px!important;
      background:linear-gradient(135deg,#7862E5,#649BEA)!important;box-shadow:0 5px 12px rgba(104,83,198,.20)!important
    }
    @media(max-width:560px){
      main.ws-home-page .ws-post-feed article.ws-home-post-card{border-radius:20px!important;margin-bottom:14px!important}
      main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-author{padding:12px 12px 10px!important}
      main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-copy{padding:13px 14px 4px!important;font-size:14px!important}
      main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-media{margin:10px 9px 0!important;padding:4px!important}
      main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-engagement{margin:10px 11px 11px!important}
    }

    /* Premium identity treatment for the Home feed author row. */
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-author>button:first-child>.ws-home-author-avatar{
      display:grid!important;place-items:center!important;width:50px!important;height:50px!important;box-sizing:border-box!important;
      padding:3px!important;border:1px solid rgba(167,139,250,.55)!important;border-radius:50%!important;
      background:linear-gradient(135deg,#B9A5FF 0%,#9BC9F4 55%,#A8E7D8 100%)!important;
      box-shadow:0 0 0 3px rgba(255,255,255,.9),0 5px 14px rgba(103,83,174,.18)!important;
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-author>button:first-child>.ws-home-author-avatar img,
    main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-author>button:first-child>.ws-home-author-avatar>span{
      display:block!important;width:42px!important;height:42px!important;min-width:42px!important;min-height:42px!important;
      border:2px solid #fff!important;border-radius:50%!important;object-fit:cover!important;
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-author-name{
      color:#292344!important;font-size:14px!important;font-weight:850!important;letter-spacing:-.018em!important;line-height:1.25!important;
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-author-meta{gap:7px!important;margin-top:4px!important}
    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-presence{display:inline-flex!important;align-items:center!important;min-height:20px!important}
    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-presence>[role="status"]{
      display:inline-flex!important;align-items:center!important;gap:5px!important;min-height:20px!important;padding:2px 8px!important;
      border:1px solid #D9EFE5!important;border-radius:999px!important;background:linear-gradient(110deg,#F0FBF5,#EAF8F1)!important;
      color:#287A55!important;font-size:10px!important;font-weight:800!important;line-height:1!important;
      box-shadow:inset 0 1px 0 rgba(255,255,255,.95)!important;
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-presence>[role="status"]>span:first-child{
      width:7px!important;height:7px!important;flex:0 0 7px!important;border-radius:50%!important;
      background:#28B879!important;box-shadow:0 0 0 3px rgba(40,184,121,.13)!important;
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-presence>[role="status"][aria-label^="Last seen"],
    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-presence>[role="status"][aria-label="Offline"]{
      border-color:#E6E5EF!important;background:linear-gradient(110deg,#F8F7FC,#F1F3F8)!important;color:#77758B!important;
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-presence>[role="status"][aria-label^="Last seen"]>span:first-child,
    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-presence>[role="status"][aria-label="Offline"]>span:first-child{
      background:#A4A3B5!important;box-shadow:0 0 0 3px rgba(164,163,181,.12)!important;
    }
    @media(max-width:560px){
      main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-author>button:first-child>.ws-home-author-avatar{width:47px!important;height:47px!important}
      main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-author>button:first-child>.ws-home-author-avatar img,
      main.ws-home-page .ws-post-feed article.ws-home-post-card>.ws-home-post-author>button:first-child>.ws-home-author-avatar>span{width:39px!important;height:39px!important;min-width:39px!important;min-height:39px!important}
      main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-author-name{font-size:13px!important}
    }

    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-post-options-trigger {
      display:grid!important;place-items:center!important;flex:0 0 40px!important;width:40px!important;height:40px!important;
      padding:0!important;border:1px solid rgba(174,157,239,.48)!important;border-radius:14px!important;
      color:#6755B8!important;background:linear-gradient(145deg,#F0EAFE 0%,#E6EEFF 100%)!important;
      box-shadow:0 5px 12px rgba(105,83,194,.13),inset 0 1px 0 rgba(255,255,255,.96)!important;
      font-size:23px!important;font-weight:900!important;line-height:1!important;letter-spacing:1px!important;cursor:pointer!important;
      transition:transform .16s ease,box-shadow .16s ease,background .16s ease!important;
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-post-options-trigger[aria-expanded="true"] {
      color:#fff!important;border-color:transparent!important;background:linear-gradient(135deg,#765FE5,#659CEB)!important;
      box-shadow:0 7px 16px rgba(105,83,194,.25)!important;
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-post-options-trigger:active {transform:scale(.94)!important}
    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-post-options-trigger:focus-visible,
    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-post-options-menu button:focus-visible {
      outline:3px solid rgba(129,105,231,.34)!important;outline-offset:2px!important;
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-post-options-menu {
      width:min(258px,calc(100vw - 34px))!important;padding:9px!important;gap:5px!important;
      border:1px solid rgba(190,179,235,.72)!important;border-radius:19px!important;
      background:linear-gradient(145deg,rgba(255,255,255,.99),rgba(248,246,255,.99) 58%,rgba(241,248,255,.99))!important;
      box-shadow:0 19px 44px rgba(67,54,128,.19),0 4px 12px rgba(17,24,39,.07),inset 0 1px 0 #fff!important;
      backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-post-options-menu [role="menuitem"] {
      display:flex!important;align-items:center!important;gap:9px!important;width:100%!important;min-height:43px!important;
      box-sizing:border-box!important;padding:10px 11px!important;border:1px solid transparent!important;border-radius:12px!important;
      color:#38415B!important;background:rgba(255,255,255,.62)!important;text-align:left!important;
      font-size:12px!important;font-weight:750!important;line-height:1.25!important;cursor:pointer!important;
      transition:background .15s ease,border-color .15s ease,transform .15s ease!important;
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-post-options-menu [role="menuitem"]:not(:disabled):hover {
      border-color:#DCD5F7!important;background:linear-gradient(105deg,#F0EBFF,#EAF3FF)!important;color:#5544A0!important;
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-post-options-menu [role="menuitem"]:active {transform:scale(.985)!important}
    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-post-options-menu [role="menuitem"]:disabled {opacity:.58!important;cursor:not-allowed!important}
    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-post-options-menu .ws-destructive-action {
      margin-top:2px!important;border-color:#F8D7DC!important;color:#B42336!important;
      background:linear-gradient(105deg,#FFF0F1,#FFF7F5)!important;
    }
    main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-post-options-menu .ws-destructive-action:hover {
      border-color:#F1B9C1!important;background:linear-gradient(105deg,#FFE4E7,#FFF0EB)!important;color:#A51D30!important;
    }
    @media(max-width:380px){
      main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-post-options-trigger{flex-basis:38px!important;width:38px!important;height:38px!important}
      main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-post-options-menu{right:9px!important;width:min(250px,calc(100vw - 28px))!important}
    }
    @media(prefers-reduced-motion:reduce){
      main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-post-options-trigger,
      main.ws-home-page .ws-post-feed article.ws-home-post-card .ws-home-post-options-menu [role="menuitem"]{transition:none!important}
    }


  `}</style><div style={{ display: 'flex', alignItems: 'baseline', gap: 8, margin: '2px 2px 12px', padding: '0 2px' }}><h2 style={{ margin: 0, color: '#111827', fontSize: 16, lineHeight: 1.3, fontWeight: 750, letterSpacing: '-.015em' }}>Latest posts</h2><span style={{ marginLeft: 'auto', color: '#9CA3AF', fontSize: 11, fontWeight: 600 }}>From your community</span></div>{error && <p role="alert">{error}</p>}
    {successPopup && <div role="status" aria-live="polite" style={{ position: 'fixed', inset: 0, zIndex: 1400, display: 'grid', placeItems: 'center', padding: 20, boxSizing: 'border-box', background: 'rgba(17,24,39,.28)', backdropFilter: 'blur(3px)', WebkitBackdropFilter: 'blur(3px)' }}><div style={{ width: 'min(360px, calc(100vw - 40px))', boxSizing: 'border-box', padding: '20px 18px', borderRadius: 18, background: '#FFFFFF', border: '1px solid #DBEAFE', boxShadow: '0 16px 42px rgba(17,24,39,.18)', textAlign: 'center' }}><div aria-hidden="true" style={{ width: 42, height: 42, display: 'grid', placeItems: 'center', margin: '0 auto 11px', borderRadius: '50%', background: '#EFF6FF', color: '#2563EB', fontSize: 23, fontWeight: 900 }}>✓</div><p style={{ margin: 0, color: '#1F2937', fontSize: 14, lineHeight: 1.5, fontWeight: 650 }}>{successPopup}</p></div></div>}
    {posts.map((post) => {
      const isOwner = post.profile_id === profileId; const privacy = (post.privacy ?? 'public') as PostPrivacy; const counts = reactionCounts[post.id] ?? {}; const myReaction = myReactions[post.id]; const totalReactions = Object.values(counts).reduce((sum, value) => sum + value, 0); const postComments = comments[post.id] ?? []; const latestComment = postComments[postComments.length - 1]; const attachments = post.attachments ?? [];
      const imageAttachments = attachments.filter((attachment: any) => attachment.kind === 'image');
      const allImages = attachments.length > 0 && imageAttachments.length === attachments.length;
      const renderImage = (attachment: any, index: number, extraCount = 0) => <button key={attachment.id} type="button" onClick={() => openMedia('image', attachment.public_url, attachment.file_name ?? 'Post image')} aria-label={`Open ${attachment.file_name ?? 'post image'}`} style={{ position: 'relative', display: 'block', width: '100%', minWidth: 0, height: '100%', maxWidth: '100%', padding: 0, margin: 0, border: 0, background: 'transparent', cursor: 'zoom-in', overflow: 'hidden', borderRadius: 13 }}><img src={attachment.public_url} alt={attachment.file_name ?? 'Post image'} style={{ display: 'block', width: '100%', height: '100%', maxWidth: '100%', objectFit: 'cover' }} />{extraCount > 0 && index === 3 && <span aria-hidden="true" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none', background: 'rgba(0,0,0,.52)', color: '#fff', fontSize: 28, fontWeight: 800 }}>{`+${extraCount}`}</span>}</button>;
      const imageCollage = allImages && imageAttachments.length > 1 ? <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gridTemplateRows: imageAttachments.length === 2 ? 'minmax(0, 1fr)' : 'minmax(0, 1fr) minmax(0, 1fr)', gap: 4, width: '100%', minWidth: 0, maxWidth: '100%', height: imageAttachments.length === 2 ? 300 : 420, overflow: 'hidden', borderRadius: 13 }}>
        {imageAttachments.slice(0, 4).map((attachment: any, index: number) => <div key={attachment.id} style={{ minWidth: 0, minHeight: 0, gridColumn: imageAttachments.length === 3 && index === 2 ? '1 / -1' : undefined }}>{renderImage(attachment, index, imageAttachments.length > 4 ? imageAttachments.length - 4 : 0)}</div>)}
      </div> : null;
      const singleImage = allImages && imageAttachments.length === 1 ? <button key={imageAttachments[0].id} type="button" onClick={() => openMedia('image', imageAttachments[0].public_url, imageAttachments[0].file_name ?? 'Post image')} aria-label={`Open ${imageAttachments[0].file_name ?? 'post image'}`} style={{ display: 'block', width: '100%', maxWidth: '100%', padding: 0, margin: 0, border: 0, background: 'transparent', cursor: 'zoom-in', overflow: 'hidden', borderRadius: 13 }}><img src={imageAttachments[0].public_url} alt={imageAttachments[0].file_name ?? 'Post image'} style={{ display: 'block', width: '100%', maxWidth: '100%', maxHeight: 520, objectFit: 'contain', borderRadius: 13, boxShadow: '0 2px 8px rgba(17,24,39,.06)' }} /></button> : null;
      const rootComments = postComments.filter((comment) => !comment.parent_comment_id);
      const latestProfile = latestComment ? commentProfile(latestComment) : null;
      return <article key={post.id} className="ws-home-post-card" style={{ ...glassCard, position: 'relative', marginBottom: 14, padding: 14, borderRadius: 18, minWidth: 0, maxWidth: '100%', boxSizing: 'border-box', overflow: 'visible' }}>
        <header className="ws-home-post-author" style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, padding: '2px 2px 10px', borderBottom: '1px solid #E5E7EB' }}><button type="button" onClick={() => navigate('/profile/' + encodeURIComponent(post.profile_id))} aria-label={'Open public profile of ' + (post.profiles?.display_name ?? 'User')} style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0, padding: 0, border: 0, borderRadius: 10, background: 'transparent', color: '#111827', textAlign: 'left', cursor: 'pointer' }}><span className="ws-home-author-avatar" style={{ flexShrink: 0, padding: 2, borderRadius: '50%', background: '#EFF6FF', boxShadow: '0 1px 4px rgba(17,24,39,.06)' }}>{post.profiles?.avatar_url ? <img src={post.profiles.avatar_url} alt="" width={42} height={42} style={{ display: 'block', borderRadius: '50%', objectFit: 'cover' }} /> : <span aria-hidden="true" style={{ width: 42, height: 42, borderRadius: '50%', display: 'grid', placeItems: 'center', background: '#F8F9FA' }}>👤</span>}</span><span style={{ minWidth: 0, flex: 1 }}><strong className="ws-home-author-name" style={{ display: 'block', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 14 }}>{post.profiles?.display_name ?? 'User'}</strong><span className="ws-home-author-meta" style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap', marginTop: 2 }}><span className="ws-home-presence"><OnlineStatusLabel status={postPresence[post.profile_id]} /></span><small style={{ opacity: .55, fontSize: 11 }}>{new Date(post.created_at).toLocaleString()}</small></span></span></button><span style={{ fontSize: 10, opacity: .55, fontWeight: 700, padding: '5px 8px', borderRadius: 999, background: '#F8F9FA', border: '1px solid #E5E7EB', whiteSpace: 'nowrap' }}>{privacyLabels[privacy]}</span><button type="button" className="ws-home-post-options-trigger" aria-label="Post options" aria-haspopup="menu" aria-expanded={openMenuId === post.id} onClick={() => setOpenMenuId(openMenuId === post.id ? null : post.id)} style={{ ...softButton, width: 34, height: 34, padding: 0, fontSize: 18 }}>⋯</button></header>
        {openMenuId === post.id && <div role="menu" aria-label="Post actions" className="ws-home-post-options-menu" style={{ position: 'absolute', right: 14, top: 62, zIndex: 20, width: 'min(236px, calc(100vw - 40px))', maxHeight: 'min(360px, calc(100dvh - 104px))', overflowY: 'auto', overflowX: 'hidden', padding: 8, display: 'grid', gap: 4, background: 'rgba(255,255,255,.98)', border: '1px solid rgba(229,231,235,.95)', borderRadius: 18, boxShadow: '0 16px 40px rgba(17,24,39,.18), 0 3px 10px rgba(17,24,39,.06)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch' }}>
          {isOwner ? <><button role="menuitem" type="button" onClick={() => void openExistingPostTagPicker(post.id)} disabled={existingTagLoading} style={{ border: 0, borderRadius: 11, padding: '10px 11px', background: '#EFF6FF', color: '#1D4ED8', textAlign: 'left', fontSize: 13, fontWeight: 800, cursor: 'pointer' }}>🏷️　Tag People</button><div style={{ height: 1, margin: '4px 5px', background: '#E5E7EB' }} /><span style={{ padding: '5px 9px 3px', color: '#6B7280', fontSize: 10, fontWeight: 800, letterSpacing: '.09em', textTransform: 'uppercase' }}>Post audience</span>{(['public', 'friends', 'private'] as PostPrivacy[]).map((value) => <button key={value} role="menuitem" type="button" onClick={() => void changePrivacy(post.id, value)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, width: '100%', border: 0, borderRadius: 11, padding: '10px 11px', background: privacy === value ? '#EFF6FF' : 'transparent', color: privacy === value ? '#1D4ED8' : '#374151', textAlign: 'left', fontSize: 13, fontWeight: privacy === value ? 800 : 650, cursor: 'pointer' }}><span>{privacyLabels[value]}</span>{privacy === value && <span aria-label="Selected">✓</span>}</button>)}<div style={{ height: 1, margin: '4px 5px', background: '#E5E7EB' }} /><button role="menuitem" type="button" onClick={() => startEdit(post)} style={{ border: 0, borderRadius: 11, padding: '10px 11px', background: 'transparent', color: '#374151', textAlign: 'left', fontSize: 13, fontWeight: 650, cursor: 'pointer' }}>✏️　Edit post</button><button role="menuitem" type="button" className="ws-destructive-action" onClick={() => { setOpenMenuId(null); setConfirmDeleteId(post.id); }} style={{ border: 0, borderRadius: 11, padding: '10px 11px', background: '#FEF2F2', color: '#B91C1C', textAlign: 'left', fontSize: 13, fontWeight: 750, cursor: 'pointer' }}>🗑️　Delete post</button></> : <><span style={{ padding: '5px 9px 3px', color: '#6B7280', fontSize: 10, fontWeight: 800, letterSpacing: '.09em', textTransform: 'uppercase' }}>Post options</span><button role="menuitem" type="button" disabled={tagMeSubmittingId === post.id || (post.timelineTaggedForProfile && scope === 'profile' && (feedProfileId ?? profileId) === profileId)} onClick={() => void requestTagMe(post)} style={{ border: 0, borderRadius: 11, padding: '10px 11px', background: '#EFF6FF', color: '#1D4ED8', textAlign: 'left', fontSize: 13, fontWeight: 800, cursor: 'pointer' }}>{post.timelineTaggedForProfile && scope === 'profile' && (feedProfileId ?? profileId) === profileId ? '✓　Already on your timeline' : (tagMeSubmittingId === post.id ? 'Sending request…' : 'Tag Me')}</button><button role="menuitem" type="button" onClick={() => void hidePost(post)} style={{ border: 0, borderRadius: 11, padding: '10px 11px', background: 'transparent', color: '#374151', textAlign: 'left', fontSize: 13, fontWeight: 650, cursor: 'pointer' }}>🙈　I don't want to see this</button><button role="menuitem" type="button" onClick={() => { setReportPostId(post.id); setReportError(null); setReportReasonOpen(false); setOpenMenuId(null); }} style={{ border: 0, borderRadius: 11, padding: '10px 11px', background: 'transparent', color: '#B91C1C', textAlign: 'left', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>⚑　Report this post</button><button role="menuitem" type="button" onClick={async () => { const url = `${window.location.origin}/?post=${encodeURIComponent(post.id)}`; try { await navigator.clipboard.writeText(url); setOpenMenuId(null); setError('Post link copied.'); } catch { setError('Could not copy the post link on this device.'); } }} style={{ border: 0, borderRadius: 11, padding: '10px 11px', background: 'transparent', color: '#374151', textAlign: 'left', fontSize: 13, fontWeight: 650, cursor: 'pointer' }}>🔗　Copy link</button></>}
        </div>}
        {editingId === post.id ? <div style={{ marginTop: 10 }}><textarea value={editContent} onChange={(event) => setEditContent(event.target.value)} rows={4} style={{ width: '100%', boxSizing: 'border-box', border: '1px solid #E5E7EB', borderRadius: 14, padding: 10, resize: 'vertical' }} /><div style={{ display: 'flex', gap: 8, marginTop: 7 }}><button type="button" onClick={() => void saveEdit(post.id)} style={{ ...softButton, padding: '7px 13px' }}>Save</button><button type="button" onClick={() => setEditingId(null)} style={{ ...softButton, padding: '7px 13px' }}>Cancel</button></div></div> : post.content && (()=>{const link=findSharedPageLink(post.content),page=link?sharedPagePreviews[link.key]:undefined;return <div className="ws-home-post-copy" style={{marginTop:12,overflowWrap:'anywhere',lineHeight:1.55,fontSize:14}}>{link?.before&&<span>{link.before}</span>}{link&&page?<button type="button" onClick={()=>navigate('/pages/'+encodeURIComponent(page.slug||page.id))} aria-label={'Open Page '+page.name} style={{display:'block',width:'100%',margin:'8px 0 3px',padding:0,overflow:'hidden',border:'1px solid #E5EAF2',borderRadius:14,background:'#fff',color:'#172033',textAlign:'left',cursor:'pointer'}}><span style={{display:'block',height:130,overflow:'hidden',background:'linear-gradient(135deg,#DBEAFE,#EFF6FF 55%,#E5E7EB)'}}>{page.cover_photo_url&&<img src={page.cover_photo_url} alt="" style={{display:'block',width:'100%',height:'100%',objectFit:'cover'}}/>}</span><span style={{display:'flex',alignItems:'center',gap:11,padding:'10px 12px'}}>{page.profile_photo_url?<img src={page.profile_photo_url} alt="" width={46} height={46} style={{width:46,height:46,flex:'0 0 46px',marginTop:-24,position:'relative',borderRadius:12,objectFit:'cover',border:'2px solid #fff',boxShadow:'0 2px 8px rgba(15,23,42,.14)'}}/>:<span style={{display:'grid',placeItems:'center',width:46,height:46,flex:'0 0 46px',marginTop:-24,position:'relative',borderRadius:12,background:'#EFF6FF',color:'#2563EB',fontWeight:900}}>P</span>}<span style={{display:'block',minWidth:0,flex:1}}><strong style={{display:'block',fontSize:14,lineHeight:1.3}}>{page.name}</strong><small style={{display:'block',marginTop:3,color:'#64748B',fontSize:11}}>{page.category} · Work Social Page</small></span><span aria-hidden="true" style={{color:'#2563EB',fontSize:19,fontWeight:800}}>›</span></span></button>:post.content}{link?.after&&<span>{link.after}</span>}</div>})()}
        {post.taggedProfiles?.length > 0 && <div style={{display:'flex',alignItems:'center',gap:4,flexWrap:'wrap',margin:'7px 2px 0',fontSize:11,color:'#6B7280'}}><span>with</span>{(expandedTaggedPosts[post.id] ? post.taggedProfiles : post.taggedProfiles.slice(0, 3)).map((tagged:any,index:number)=><span key={tagged.id}>{index>0?', ':''}<button type="button" onClick={()=>navigate('/profile/'+encodeURIComponent(tagged.id))} style={{padding:0,border:0,background:'transparent',color:'#2563EB',font:'inherit',fontWeight:800,cursor:'pointer'}}>{tagged.display_name??tagged.username??'User'}</button></span>)}{post.taggedProfiles.length > 3 && <button type="button" onClick={() => setExpandedTaggedPosts(current => ({ ...current, [post.id]: !current[post.id] }))} style={{padding:0,border:0,background:'transparent',color:'#2563EB',font:'inherit',fontWeight:850,cursor:'pointer',marginLeft:3}}>{expandedTaggedPosts[post.id] ? 'Less' : 'More (' + (post.taggedProfiles.length - 3) + ')'}</button>}</div>}
        {attachments.length > 0 && <div className="ws-home-post-media" style={{ display: 'grid', gap: 8, marginTop: 11, minWidth: 0, maxWidth: '100%', overflow: 'hidden' }}>{allImages ? (imageAttachments.length === 1 ? singleImage : imageCollage) : attachments.map((attachment: any) => attachment.kind === 'image' ? <button key={attachment.id} type="button" onClick={() => openMedia('image', attachment.public_url, attachment.file_name ?? 'Post image')} aria-label={`Open ${attachment.file_name ?? 'post image'}`} style={{ display: 'block', width: '100%', maxWidth: '100%', padding: 0, margin: 0, border: 0, background: 'transparent', cursor: 'zoom-in', overflow: 'hidden', borderRadius: 13 }}><img src={attachment.public_url} alt={attachment.file_name ?? 'Post image'} style={{ display: 'block', width: '100%', maxWidth: '100%', maxHeight: 520, objectFit: 'contain', borderRadius: 13, boxShadow: '0 2px 8px rgba(17,24,39,.06)' }} /></button> : attachment.kind === 'video' ? <button key={attachment.id} type="button" onClick={() => openMedia('video', attachment.public_url, attachment.file_name ?? 'Post video')} aria-label={`Open ${attachment.file_name ?? 'Post video'}`} style={{ display: 'block', width: '100%', maxWidth: '100%', padding: 0, margin: 0, border: 0, background: 'transparent', cursor: 'zoom-in', overflow: 'hidden', borderRadius: 13 }}><video src={attachment.public_url} controls preload="metadata" onClick={(event) => event.stopPropagation()} style={{ display: 'block', width: '100%', maxWidth: '100%', maxHeight: 520, borderRadius: 13 }} /> </button> : <a key={attachment.id} href={attachment.public_url} target="_blank" rel="noreferrer">📎 {attachment.file_name ?? 'Attached file'}</a>)}</div>}
        {(post.location_name || post.latitude !== null) && <div style={{ marginTop: 9, display: 'inline-flex', padding: '6px 9px', borderRadius: 999, background: '#F8F9FA', border: '1px solid #E5E7EB', fontSize: 11 }}>📍 {post.location_name ?? `${Number(post.latitude).toFixed(5)}, ${Number(post.longitude).toFixed(5)}`}</div>}
        <footer className="ws-home-post-engagement" style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #E5E7EB' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, minWidth: 0 }}><div ref={(node) => { reactionRefs.current[post.id] = node; }} style={{ position: 'relative', minWidth: 0 }}><button type="button" aria-haspopup="true" aria-expanded={openReactionId === post.id} onClick={() => setOpenReactionId(openReactionId === post.id ? null : post.id)} style={{ ...softButton, padding: '7px 12px', fontSize: 12 }}>{myReaction ? `${reactionEmoji[myReaction]} ${counts[myReaction] ?? 0}` : `❤️ Like${totalReactions ? ` (${totalReactions})` : ''}`}</button>{openReactionId === post.id && <div role="group" aria-label="Reactions" style={{ position: 'absolute', left: 0, bottom: 'calc(100% + 7px)', zIndex: 5, display: 'flex', gap: 5, padding: 8, background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 14, boxShadow: '0 4px 12px rgba(17,24,39,.08)' }}>{reactionOptions.map((item) => <button key={item.value} type="button" aria-label={item.label} title={item.label} onClick={() => void react(post.id, item.value)} style={{ border: 0, background: 'transparent', borderRadius: 9, padding: 3, fontSize: 21, cursor: 'pointer' }}>{item.emoji}</button>)}</div>}</div><button type="button" onClick={async () => { const url = `${window.location.origin}/?post=${encodeURIComponent(post.id)}`; if (navigator.share) await navigator.share({ title: 'Work Social post', text: post.content ?? '', url }); else await navigator.clipboard.writeText(url); }} style={{ ...softButton, padding: '7px 12px', fontSize: 12 }}>↗️ Share</button></div>
          {openCommentsId !== post.id && latestComment && <div style={{ marginTop: 10, padding: 9, borderRadius: 13, background: '#F8F9FA', border: '1px solid #E5E7EB', minWidth: 0 }}><div style={{ display: 'flex', gap: 8, alignItems: 'center', minWidth: 0 }}>{latestProfile?.avatar_url ? <img src={latestProfile.avatar_url} alt="" width={28} height={28} style={{ borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} /> : <div aria-hidden="true" style={{ width: 28, height: 28, borderRadius: '50%', display: 'grid', placeItems: 'center', background: '#F8F9FA', flexShrink: 0 }}>👤</div>}<strong style={{ fontSize: 12 }}>{latestProfile?.display_name ?? 'User'}</strong><span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12, opacity: .72 }}>{latestComment.content}</span></div><button type="button" onClick={() => setOpenCommentsId(post.id)} style={{ ...softButton, display: 'block', marginTop: 7, padding: '5px 10px', fontSize: 11 }}>View all {postComments.length} comment{postComments.length === 1 ? '' : 's'} →</button></div>}
          {openCommentsId === post.id && <section className="ws-home-comments-panel" aria-label="Post comments" style={{ marginTop: 12, padding: 13, borderRadius: 19, background: 'linear-gradient(145deg,#FFFFFF 0%,#F8F6FF 58%,#F1F7FF 100%)', border: '1px solid #E6E0F6', minWidth: 0, overflow: 'hidden', boxShadow: 'inset 0 1px 0 #FFFFFF,0 8px 20px rgba(91,75,150,.055)' }}>
            <header className="ws-home-comments-header" style={{ display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,padding:'0 0 8px',borderBottom:'1px solid #EEEAF6' }}>
              <span style={{display:'inline-flex',alignItems:'center',gap:7,minWidth:0,color:'#62558F',fontSize:11,fontWeight:850,letterSpacing:'.02em'}}><span aria-hidden="true" style={{width:25,height:25,display:'grid',placeItems:'center',borderRadius:9,background:'linear-gradient(135deg,#EEE9FF,#E8F2FF)',fontSize:13}}>💬</span>Comments</span>
              <button type="button" aria-label="Close comments" onClick={() => setOpenCommentsId(null)} style={{display:'grid',placeItems:'center',width:27,height:27,padding:0,border:'1px solid #ECE8F3',borderRadius:9,background:'#FFFFFF',color:'#817A91',fontSize:15,lineHeight:1,cursor:'pointer'}}>×</button>
            </header>
            <div className="ws-home-comments-list" style={{ paddingTop: 2, minWidth: 0 }}>
              {rootComments.length ? rootComments.map((comment) => renderComment(comment, postComments)) : <div className="ws-home-comments-empty" style={{ padding: '24px 10px', textAlign: 'center', color: '#827A9D' }}><span aria-hidden="true" style={{ display: 'grid', placeItems: 'center', width: 44, height: 44, margin: '0 auto 9px', borderRadius: 15, background: 'linear-gradient(145deg,#EEE9FF,#E8F2FF)', fontSize: 21 }}>✦</span><strong style={{ display: 'block', color: '#40375F', fontSize: 13 }}>Start the conversation</strong><small style={{ display: 'block', marginTop: 4, fontSize: 11 }}>Be the first to share a thought.</small></div>}
            </div>
          </section>}
          <div className="ws-home-post-composer" style={{ display: 'flex', gap: 8, marginTop: 10, minWidth: 0, padding: 5, borderRadius: 15, background: '#F8F9FA', border: '1px solid #E5E7EB', boxShadow: 'none' }}><input value={commentText[post.id] ?? ''} onChange={(event) => setCommentText((current) => ({ ...current, [post.id]: event.target.value }))} onFocus={(event) => event.currentTarget.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' })} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void addComment(post.id); } }} placeholder="Write a comment..." style={{ minWidth: 0, flex: 1, minHeight: 42, border: 0, outline: 'none', background: 'transparent', padding: '8px 9px', fontSize: 13, scrollMarginBottom: '120px' }} /><button type="button" onClick={() => void addComment(post.id)} style={{ ...softButton, padding: '8px 12px', fontSize: 12, flexShrink: 0 }}>{(commentText[post.id] ?? '').trim() ? 'Send' : 'Comment'}</button></div>
        </footer>
      </article>;
    })}
    {!error && posts.length === 0 && <p>No posts yet.</p>}
    {existingTagPostId && <div role="dialog" aria-modal="true" aria-labelledby="existing-post-tag-title" onClick={() => { if (!existingTagSubmitting) setExistingTagPostId(null); }} style={{ position: 'fixed', inset: 0, zIndex: 1250, display: 'grid', placeItems: 'center', padding: 18, boxSizing: 'border-box', background: 'rgba(10,18,32,.48)', backdropFilter: 'blur(7px)' }}>
      <div onClick={(event) => event.stopPropagation()} style={{ width: 'min(440px, calc(100vw - 36px))', maxHeight: 'min(650px, calc(100dvh - 36px))', display: 'flex', flexDirection: 'column', padding: 18, boxSizing: 'border-box', borderRadius: 20, background: '#FFFFFF', border: '1px solid #E5E7EB', boxShadow: '0 18px 48px rgba(17,24,39,.2)' }}>
        <h2 id="existing-post-tag-title" style={{ margin: 0, color: '#111827', fontSize: 18 }}>Tag people in this post</h2>
        <p style={{ margin: '6px 0 12px', color: '#6B7280', fontSize: 12 }}>Tag friends and followers. Each person must approve before their name appears on this post.</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7, padding: 4, borderRadius: 12, background: '#F3F4F6' }}>
          <button type="button" onClick={() => { setExistingTagScope('friends'); setExistingTaggedIds([]); }} style={{ minHeight: 36, border: 0, borderRadius: 9, background: existingTagScope === 'friends' ? '#FFFFFF' : 'transparent', color: existingTagScope === 'friends' ? '#1D4ED8' : '#4B5563', fontSize: 12, fontWeight: 850 }}>Friends</button>
          <button type="button" onClick={() => { setExistingTagScope('everyone'); setExistingTaggedIds(existingTagEveryone.map((person:any) => person.id)); }} style={{ minHeight: 36, border: 0, borderRadius: 9, background: existingTagScope === 'everyone' ? '#FFFFFF' : 'transparent', color: existingTagScope === 'everyone' ? '#1D4ED8' : '#4B5563', fontSize: 12, fontWeight: 850 }}>Everyone ({existingTagEveryone.length})</button>
        </div>
        <div style={{ flex: 1, minHeight: 90, overflowY: 'auto', marginTop: 8 }}>
          {(existingTagScope === 'friends' ? existingTagFriends : existingTagEveryone).length ? (existingTagScope === 'friends' ? existingTagFriends : existingTagEveryone).map((person:any) => <label key={person.id} style={{ display: 'flex', alignItems: 'center', gap: 9, minHeight: 42, padding: '5px 2px', borderBottom: '1px solid #F3F4F6', color: '#111827', fontSize: 13 }}>
            <input type="checkbox" checked={existingTaggedIds.includes(person.id)} disabled={existingTagSubmitting || existingTagScope === 'everyone'} onChange={event => setExistingTaggedIds(current => event.target.checked ? [...current, person.id] : current.filter(id => id !== person.id))} />
            {person.avatar_url ? <img src={person.avatar_url} alt="" width={30} height={30} style={{ borderRadius: '50%', objectFit: 'cover' }} /> : <span aria-hidden="true" style={{ width: 30, height: 30, display: 'grid', placeItems: 'center', borderRadius: '50%', background: '#F3F4F6' }}>👤</span>}
            <span>{person.display_name ?? 'Work Social friend'}</span>
          </label>) : <p style={{ padding: 12, color: '#6B7280', fontSize: 12, textAlign: 'center' }}>No eligible people available.</p>}
        </div>
        <small style={{ marginTop: 8, color: '#64748B', fontSize: 11 }}>{existingTagScope === 'everyone' ? 'Everyone selects all eligible friends and followers — not all app users.' : existingTaggedIds.length + ' selected'}</small>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 13 }}>
          <button type="button" disabled={existingTagSubmitting} onClick={() => setExistingTagPostId(null)} style={{ ...softButton, minHeight: 40, padding: '0 13px' }}>Cancel</button>
          <button type="button" disabled={existingTagSubmitting || !existingTaggedIds.length} onClick={() => void sendExistingPostTagRequests()} style={{ minHeight: 40, padding: '0 15px', border: 0, borderRadius: 10, background: existingTagSubmitting || !existingTaggedIds.length ? '#E5E7EB' : '#2563EB', color: existingTagSubmitting || !existingTaggedIds.length ? '#6B7280' : '#FFFFFF', fontSize: 12, fontWeight: 850 }}>{existingTagSubmitting ? 'Sending…' : 'Send tag requests'}</button>
        </div>
      </div>
    </div>}
    {reportPostId && <div role="dialog" aria-modal="true" aria-labelledby="report-post-title" onClick={() => { if (!reportSubmitting) setReportPostId(null); }} style={{ position: 'fixed', inset: 0, zIndex: 1200, display: 'grid', placeItems: 'center', padding: 18, boxSizing: 'border-box', background: 'rgba(10,18,32,.48)', backdropFilter: 'blur(7px)', WebkitBackdropFilter: 'blur(7px)' }}>
      <div onClick={(event) => event.stopPropagation()} style={{ width: 'min(420px, calc(100vw - 36px))', boxSizing: 'border-box', padding: 20, borderRadius: 22, background: '#FFFFFF', border: '1px solid #E5E7EB', boxShadow: '0 16px 44px rgba(17,24,39,.18)' }}>
        <h2 id="report-post-title" style={{ margin: 0, fontSize: 19, color: '#111827' }}>Report this post</h2>
        <p style={{ margin: '7px 0 14px', color: '#6B7280', fontSize: 13, lineHeight: 1.45 }}>Choose the reason that best describes the problem. Your report is private.</p>
        <label htmlFor="post-report-reason" style={{ display: 'block', marginBottom: 6, color: '#374151', fontSize: 12, fontWeight: 750 }}>Reason</label>
        <div style={{ position: 'relative', width: '100%' }}>
          <button id="post-report-reason" type="button" aria-haspopup="listbox" aria-expanded={reportReasonOpen} onClick={() => setReportReasonOpen((open) => !open)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, width: '100%', minHeight: 46, boxSizing: 'border-box', padding: '10px 12px', border: '1px solid #D1D5DB', borderRadius: 12, background: '#FFFFFF', color: '#111827', fontSize: 13, fontWeight: 800, textAlign: 'left', cursor: 'pointer', boxShadow: reportReasonOpen ? '0 0 0 3px rgba(37,99,235,.10)' : '0 1px 3px rgba(17,24,39,.04)' }}>
            <span>{({ spam: 'Spam', harassment: 'Harassment or bullying', hate: 'Hate speech', violence: 'Violence or dangerous content', nudity: 'Nudity or sexual content', false_information: 'False information', other: 'Something else' } as Record<string, string>)[reportReason]}</span>
            <span aria-hidden="true" style={{ color: '#6B7280', fontSize: 15, transform: reportReasonOpen ? 'rotate(180deg)' : 'none', transition: 'transform .16s ease' }}>⌄</span>
          </button>
          {reportReasonOpen && <div role="listbox" aria-labelledby="post-report-reason" style={{ position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0, zIndex: 20, maxHeight: 230, overflowY: 'auto', padding: 5, border: '1px solid #E5E7EB', borderRadius: 13, background: '#FFFFFF', boxShadow: '0 12px 28px rgba(17,24,39,.14)' }}>
            {([{ value: 'spam', label: 'Spam' }, { value: 'harassment', label: 'Harassment or bullying' }, { value: 'hate', label: 'Hate speech' }, { value: 'violence', label: 'Violence or dangerous content' }, { value: 'nudity', label: 'Nudity or sexual content' }, { value: 'false_information', label: 'False information' }, { value: 'other', label: 'Something else' }] as const).map((option) => <button key={option.value} type="button" role="option" aria-selected={reportReason === option.value} onClick={() => { setReportReason(option.value); setReportReasonOpen(false); }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, width: '100%', minHeight: 40, padding: '9px 10px', border: 0, borderRadius: 9, background: reportReason === option.value ? '#EFF6FF' : '#FFFFFF', color: reportReason === option.value ? '#1D4ED8' : '#111827', fontSize: 13, fontWeight: 800, textAlign: 'left', cursor: 'pointer' }}>
              <span>{option.label}</span>{reportReason === option.value && <span aria-hidden="true" style={{ color: '#2563EB', fontWeight: 900 }}>✓</span>}
            </button>)}
          </div>}
        </div>
        {reportError && <div role="alert" style={{ marginTop: 11, padding: '10px 12px', border: '1px solid #FECACA', borderRadius: 11, background: '#FEF2F2', color: '#B91C1C', fontSize: 12, fontWeight: 650, lineHeight: 1.45 }}>{reportError}</div>}
        <label htmlFor="post-report-details" style={{ display: 'block', margin: '12px 0 6px', color: '#374151', fontSize: 12, fontWeight: 750 }}>Additional details (optional)</label>
        <textarea id="post-report-details" value={reportDetails} onChange={(event) => setReportDetails(event.target.value.slice(0, 1000))} rows={3} placeholder="Tell us a little more..." style={{ width: '100%', boxSizing: 'border-box', resize: 'vertical', padding: 10, border: '1px solid #D1D5DB', borderRadius: 11, font: 'inherit', fontSize: 13 }} />
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 17 }}><button type="button" disabled={reportSubmitting} onClick={() => setReportPostId(null)} style={{ ...softButton, padding: '9px 14px', opacity: reportSubmitting ? .6 : 1 }}>Cancel</button><button type="button" disabled={reportSubmitting} onClick={() => void submitPostReport()} style={{ padding: '9px 15px', border: 0, borderRadius: 999, background: '#DC2626', color: '#FFFFFF', fontWeight: 800, cursor: reportSubmitting ? 'wait' : 'pointer', opacity: reportSubmitting ? .7 : 1 }}>{reportSubmitting ? 'Submitting…' : 'Submit report'}</button></div>
      </div>
    </div>}
    {confirmDeleteId && <div role="dialog" aria-modal="true" aria-labelledby="delete-post-title" onClick={(event) => event.stopPropagation()} style={{ position: 'fixed', inset: 0, zIndex: 1100, display: 'grid', placeItems: 'center', padding: 18, boxSizing: 'border-box', background: 'rgba(10,18,32,.48)', backdropFilter: 'blur(7px)', WebkitBackdropFilter: 'blur(7px)' }}>
      <div style={{ width: 'min(420px, calc(100vw - 36px))', maxWidth: '100%', boxSizing: 'border-box', padding: 22, borderRadius: 22, background: '#FFFFFF', border: '1px solid #E5E7EB', boxShadow: '0 8px 24px rgba(17,24,39,.12)' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 13 }}>
          <div aria-hidden="true" style={{ width: 44, height: 44, flexShrink: 0, display: 'grid', placeItems: 'center', borderRadius: 14, background: '#FEF2F2', border: '1px solid #FECACA', boxShadow: '0 2px 6px rgba(153,27,27,.08)', fontSize: 21 }}>⚠️</div>
          <div style={{ minWidth: 0, flex: 1 }}><h2 id="delete-post-title" style={{ margin: 0, fontSize: 20, lineHeight: 1.25 }}>Delete post?</h2><p style={{ margin: '8px 0 0', color: '#4B5563', lineHeight: 1.5, fontSize: 13 }}>This post will be permanently deleted. This action cannot be undone.</p></div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 9, marginTop: 22, flexWrap: 'wrap' }}><button type="button" onClick={() => setConfirmDeleteId(null)} style={{ ...softButton, minWidth: 92, padding: '9px 15px', color: '#4B5563' }}>Cancel</button><button type="button" onClick={() => { const postId = confirmDeleteId; setConfirmDeleteId(null); if (postId) void removePost(postId); }} style={{ minWidth: 92, padding: '9px 15px', border: '1px solid rgba(175,35,45,.24)', borderRadius: 999, background: '#DC2626', color: '#FFFFFF', boxShadow: '0 2px 6px rgba(153,27,27,.12)', cursor: 'pointer', fontWeight: 800 }}>Delete</button></div>
      </div>
    </div>}
    {lightboxMedia && <div role="dialog" aria-modal="true" aria-label="Media viewer" onClick={() => setLightboxMedia(null)} style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,.92)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, boxSizing: 'border-box' }}>
      <button type="button" aria-label="Close media viewer" onClick={() => setLightboxMedia(null)} style={{ position: 'absolute', top: 16, right: 16, zIndex: 1002, width: 44, height: 44, border: 0, borderRadius: '50%', background: 'rgba(0,0,0,.6)', color: '#fff', fontSize: 28, lineHeight: 1, cursor: 'pointer' }}>×</button>
      <div onClick={(event) => event.stopPropagation()} style={{ position: 'relative', width: '100%', height: '100%', maxWidth: 1400, display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: 0, minHeight: 0 }}>
        {lightboxMedia.type === 'image' ? <img src={lightboxMedia.url} alt={lightboxMedia.alt ?? 'Full screen view'} style={{ display: 'block', maxWidth: '95vw', maxHeight: '90vh', width: 'auto', height: 'auto', objectFit: 'contain', borderRadius: 10 }} /> : <video src={lightboxMedia.url} controls autoPlay playsInline preload="metadata" style={{ display: 'block', maxWidth: '95vw', maxHeight: '90vh', width: 'auto', height: 'auto', borderRadius: 10 }} />}
      </div>
    </div>}
  </section>;
}
