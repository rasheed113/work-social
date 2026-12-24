import { useCallback, useEffect, useMemo, useState } from 'react';
import { navigate } from '../../../app/navigationHistory';
import { supabase } from '../../../lib/supabase/client';
import { ReactionPickerModal } from '../../posts/components/ReactionPickerModal';
import { useLanguage } from '../../../i18n/LanguageProvider';

type Reaction = 'like' | 'love' | 'haha' | 'wow' | 'sad' | 'angry';
type CommentReaction = 'like' | 'dislike' | 'angry' | 'love' | 'sad' | 'laugh';
type CommentReactionRow = { comment_id: string; profile_id: string; reaction: CommentReaction };
const commentOptions: { value: CommentReaction; emoji: string; label: string }[] = [
  { value: 'like', emoji: '👍', label: 'Like' }, { value: 'dislike', emoji: '👎', label: 'Dislike' },
  { value: 'angry', emoji: '😡', label: 'Angry' }, { value: 'love', emoji: '❤️', label: 'Love' },
  { value: 'sad', emoji: '😢', label: 'Sad' }, { value: 'laugh', emoji: '😂', label: 'Laugh' },
];
type ReactionRow = { profile_id: string; reaction: Reaction };
type CommentProfile = { id: string; display_name: string | null; username: string | null; avatar_url: string | null };
type CommentRow = {
  id: string; listing_id: string; profile_id: string; parent_comment_id: string | null;
  content: string; created_at: string; updated_at: string;
  profiles?: CommentProfile | CommentProfile[] | null;
};
const profileOf = (row: CommentRow): CommentProfile | null => Array.isArray(row.profiles) ? row.profiles[0] ?? null : row.profiles ?? null;
const options: { value: Reaction; emoji: string; label: string }[] = [
  { value: 'like', emoji: '👍', label: 'Like' }, { value: 'love', emoji: '❤️', label: 'Love' },
  { value: 'haha', emoji: '😂', label: 'Haha' }, { value: 'wow', emoji: '😮', label: 'Wow' },
  { value: 'sad', emoji: '😢', label: 'Sad' }, { value: 'angry', emoji: '😡', label: 'Angry' },
];
const profileSelect = 'profiles!marketplace_listing_comments_profile_id_fkey(id,display_name,username,avatar_url)';
const commentSelect = `id,listing_id,profile_id,parent_comment_id,content,created_at,updated_at,${profileSelect}`;

export function MarketplaceListingSocial({ listingId, profileId }: { listingId: string; profileId: string }) {
  const { t, language } = useLanguage();
  const localizedOptions = options.map((item) => ({ ...item, label: t(item.value) }));
  const localizedCommentOptions = commentOptions.map((item) => ({ ...item, label: t(item.value) }));
  const [reactions, setReactions] = useState<ReactionRow[]>([]);
  const [commentReactions, setCommentReactions] = useState<CommentReactionRow[]>([]);
  const [commentPickerId, setCommentPickerId] = useState<string | null>(null);
  const [showMoreCommentReactions, setShowMoreCommentReactions] = useState<Record<string, boolean>>({});
  const [listingOwnerId, setListingOwnerId] = useState<string | null>(null);
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [comment, setComment] = useState('');
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [replyAnchorId, setReplyAnchorId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyMention, setReplyMention] = useState<string | null>(null);
  const [replyMentionLabel, setReplyMentionLabel] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [expandedThreads, setExpandedThreads] = useState<Record<string, boolean>>({});
  const [pickerOpen, setPickerOpen] = useState(false);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    // Keep listing reactions independent from the threaded-comments schema. A missing
    // parent_comment_id column must never hide a successfully saved listing reaction.
    const [reactionResult, threadedComments, listingResult] = await Promise.all([
      supabase.from('marketplace_listing_reactions').select('profile_id,reaction').eq('listing_id', listingId),
      supabase.from('marketplace_listing_comments').select(commentSelect).eq('listing_id', listingId).order('created_at', { ascending: true }).limit(200),
      supabase.from('marketplace_listings').select('profile_id').eq('id', listingId).maybeSingle(),
    ]);

    const errors: string[] = [];
    if (reactionResult.error) errors.push(reactionResult.error.message);
    else setReactions((reactionResult.data ?? []) as ReactionRow[]);
    if (listingResult.error) errors.push(listingResult.error.message);
    else setListingOwnerId(listingResult.data?.profile_id ?? null);

    let commentRows = threadedComments.data as unknown as CommentRow[] | null;
    if (threadedComments.error) {
      // Older production schemas may not yet have the threaded-reply migration.
      // Continue supporting top-level comments and keep listing reactions visible.
      const legacy = await supabase.from('marketplace_listing_comments')
        .select('id,listing_id,profile_id,content,created_at,updated_at,profiles!marketplace_listing_comments_profile_id_fkey(id,display_name,username,avatar_url)')
        .eq('listing_id', listingId).order('created_at', { ascending: true }).limit(200);
      if (legacy.error) errors.push(legacy.error.message);
      else commentRows = (legacy.data ?? []).map((row: any) => ({ ...row, parent_comment_id: null })) as CommentRow[];
    }
    if (commentRows) {
      setComments(commentRows);
      const commentIds = commentRows.map((row) => row.id);
      if (commentIds.length) {
        const commentReactionResult = await supabase.from('marketplace_listing_comment_reactions')
          .select('comment_id,profile_id,reaction').in('comment_id', commentIds);
        if (commentReactionResult.error) errors.push(commentReactionResult.error.message);
        else setCommentReactions((commentReactionResult.data ?? []) as CommentReactionRow[]);
      } else setCommentReactions([]);
    }
    setError(errors[0] ?? '');
    setLoading(false);
  }, [listingId]);

  useEffect(() => { void load(); }, [load]);

  const myReaction = reactions.find((row) => row.profile_id === profileId)?.reaction ?? null;
  const counts = useMemo(() => reactions.reduce((all, row) => ({ ...all, [row.reaction]: (all[row.reaction] ?? 0) + 1 }), {} as Record<string, number>), [reactions]);
  const total = reactions.length;
  const roots = comments.filter((row) => !row.parent_comment_id);
  const childrenOf = (rootId: string) => comments.filter((row) => row.parent_comment_id === rootId);

  const react = async (reaction: Reaction) => {
    setSaving(true); setError('');
    const result = myReaction === reaction
      ? await supabase.from('marketplace_listing_reactions').delete().eq('listing_id', listingId).eq('profile_id', profileId)
      : await supabase.from('marketplace_listing_reactions').upsert({ listing_id: listingId, profile_id: profileId, reaction }, { onConflict: 'listing_id,profile_id' });
    setSaving(false);
    if (result.error) { setError(result.error.message); return; }
    setPickerOpen(false); await load();
  };

  const reactToComment = async (commentId: string, reaction: CommentReaction) => {
    if (saving) return;
    setSaving(true); setError('');
    const current = commentReactions.find((row) => row.comment_id === commentId && row.profile_id === profileId)?.reaction ?? null;
    const result = current === reaction
      ? await supabase.from('marketplace_listing_comment_reactions').delete().eq('comment_id', commentId).eq('profile_id', profileId)
      : await supabase.from('marketplace_listing_comment_reactions').upsert({ comment_id: commentId, profile_id: profileId, reaction }, { onConflict: 'comment_id,profile_id' });
    setSaving(false);
    if (result.error) { setError(result.error.message); return; }
    setCommentPickerId(null);
    await load();
  };

  const submitComment = async (parentId: string | null) => {
    const raw = parentId ? replyText : comment;
    const content = (parentId && replyMention ? `@${replyMention} ${raw}` : raw).trim();
    if (!content || saving) return;
    setSaving(true); setError('');
    const threadedResult = await supabase.from('marketplace_listing_comments')
      .insert({ listing_id: listingId, profile_id: profileId, parent_comment_id: parentId, content })
      .select(commentSelect).single();

    // Backward compatibility for production databases where the threaded-comments
    // migration has not been applied yet: allow a top-level comment without that column.
    const missingParentColumn = /parent_comment_id.*(schema cache|column)|column.*parent_comment_id/i.test(threadedResult.error?.message ?? '');
    let insertedComment: CommentRow | null = threadedResult.data as unknown as CommentRow | null;
    let submitError = threadedResult.error?.message ?? null;
    if (threadedResult.error && parentId === null && missingParentColumn) {
      const legacy = await supabase.from('marketplace_listing_comments')
        .insert({ listing_id: listingId, profile_id: profileId, content })
        .select('id,listing_id,profile_id,content,created_at,updated_at,profiles!marketplace_listing_comments_profile_id_fkey(id,display_name,username,avatar_url)')
        .single();
      if (legacy.error) {
        submitError = legacy.error.message;
        insertedComment = null;
      } else {
        // Normalize the legacy row locally; do not cast a success response to
        // PostgREST's failure type or mix the two query response unions.
        insertedComment = { ...legacy.data, parent_comment_id: null } as unknown as CommentRow;
        submitError = null;
      }
    }
    setSaving(false);
    if (submitError) { setError(submitError); return; }
    if (insertedComment) setComments((current) => [...current, insertedComment]);
    if (parentId) { setReplyText(''); setReplyMention(null); setReplyMentionLabel(null); setReplyToId(null); setReplyAnchorId(null); }
    else setComment('');
    setExpanded(true);
  };

  const saveEdit = async (id: string) => {
    const content = editingText.trim();
    if (!content || saving) return;
    setSaving(true);
    const result = await supabase.from('marketplace_listing_comments').update({ content, updated_at: new Date().toISOString() })
      .eq('id', id).eq('profile_id', profileId).select(commentSelect).single();
    setSaving(false);
    if (result.error) { setError(result.error.message); return; }
    if (result.data) setComments((current) => current.map((row) => row.id === id ? result.data as unknown as CommentRow : row));
    setEditingId(null); setEditingText('');
  };

  const deleteComment = async (id: string) => {
    if (saving) return;
    setSaving(true);
    const result = await supabase.from('marketplace_listing_comments').delete().eq('id', id);
    setSaving(false);
    if (result.error) { setError(result.error.message); return; }
    setComments((current) => current.filter((row) => row.id !== id && row.parent_comment_id !== id));
    setMenuId(null);
  };

  const startReply = (row: CommentRow) => {
    const author = profileOf(row);
    const rootId = row.parent_comment_id ?? row.id;
    setReplyToId(rootId);
    setReplyAnchorId(row.id);
    const isOtherAuthor = author?.id !== profileId;
    setReplyMention(isOtherAuthor && author?.username ? author.username : null);
    setReplyMentionLabel(isOtherAuthor && author ? (author.display_name?.trim() || t('member')') : null);
    setReplyText('');
    setExpanded(true);
  };

  const renderContent = (content: string) => content.split(/(@[A-Za-z0-9_]+)/g).map((part, index) => {
    const username = part.startsWith('@') ? part.slice(1).toLowerCase() : '';
    const mentioned = username ? comments.map(profileOf).find((person) => person?.username?.toLowerCase() === username) : null;
    return mentioned?.id
      ? <button key={index} type="button" onClick={() => navigate('/profile/' + encodeURIComponent(mentioned.id))} style={{ display: 'inline', padding: 0, border: 0, background: 'transparent', color: '#2563EB', font: 'inherit', fontWeight: 800, cursor: 'pointer' }}>{'@' + (mentioned.display_name || mentioned.username)}</button>
      : username ? <strong key={index} style={{ color: '#2563EB' }}>{part}</strong> : <span key={index}>{part}</span>;
  });

  const avatar = (row: CommentRow) => {
    const person = profileOf(row);
    const name = person?.display_name || person?.username || t('workSocialMember');
    const imageStyle: React.CSSProperties = { width: 30, height: 30, flex: '0 0 30px', borderRadius: '50%', objectFit: 'cover' };
    return <button type="button" onClick={() => person?.id && navigate('/profile/' + encodeURIComponent(person.id))} aria-label={`${t('openProfileOf')} ${name}`} style={{ padding: 0, border: 0, borderRadius: '50%', background: 'transparent', cursor: person?.id ? 'pointer' : 'default' }}>
      {person?.avatar_url ? <img src={person.avatar_url} alt="" style={imageStyle} /> : <span style={{ ...imageStyle, display: 'grid', placeItems: 'center', background: '#EDE9FE', color: '#62558F', fontSize: 12, fontWeight: 850 }}>{name.slice(0, 1).toUpperCase()}</span>}
    </button>;
  };

  const button: React.CSSProperties = { minHeight: 34, padding: '5px 10px', border: '1px solid #E4E9F7', borderRadius: 999, background: 'linear-gradient(135deg,#FFFFFF,#F1F5FF)', color: '#4C5680', fontSize: 11, fontWeight: 800, cursor: 'pointer' };
  const composer = (value: string, onChange: (value: string) => void, onSend: () => void, placeholder: string, mention?: string | null, removeMention?: () => void, mentionLabel?: string | null) => <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 7, marginTop: 8, padding: 6, border: '1px solid #E1E8F8', borderRadius: 14, background: '#FFFFFF', boxShadow: '0 3px 12px rgba(58,83,145,.05)' }}>
    {mention && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 8px', borderRadius: 999, background: '#EFF6FF', color: '#2563EB', fontSize: 11, fontWeight: 850 }}>@{mentionLabel || mention}<button type="button" aria-label={t('removeReplyMention')} onClick={removeMention} style={{ border: 0, padding: 0, background: 'transparent', color: '#1D4ED8', fontSize: 15, cursor: 'pointer' }}>×</button></span>}
    <textarea value={value} onChange={(event) => onChange(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); onSend(); } }} placeholder={placeholder} aria-label={placeholder} rows={1} style={{ flex: '1 1 130px', minWidth: 0, minHeight: 38, maxHeight: 104, resize: 'vertical', border: 0, outline: 'none', padding: '8px 7px', color: '#26334D', background: 'transparent', font: 'inherit', fontSize: 12, lineHeight: 1.4, scrollMarginBottom: '140px' }} />
    <button type="button" disabled={!value.trim() || saving} onClick={onSend} style={{ ...button, minWidth: 58, border: 0, color: '#FFFFFF', background: 'linear-gradient(135deg,#6957D9,#3988F5)', boxShadow: '0 4px 10px rgba(75,105,210,.2)', opacity: !value.trim() || saving ? .55 : 1 }}>{saving ? '…' : t('send')}</button>
  </div>;

  const renderComment = (row: CommentRow, depth: 0 | 1) => {
    const person = profileOf(row);
    const name = person?.display_name || person?.username || t('workSocialMember');
    const isMine = row.profile_id === profileId;
    const canDelete = isMine || (depth === 0 && listingOwnerId === profileId);
    const isEditing = editingId === row.id;
    const rowReactions = commentReactions.filter((item) => item.comment_id === row.id);
    const myCommentReaction = rowReactions.find((item) => item.profile_id === profileId)?.reaction ?? null;
    const commentReactionTotal = rowReactions.length;
    const reactionCounts = rowReactions.reduce((all, item) => ({ ...all, [item.reaction]: (all[item.reaction] ?? 0) + 1 }), {} as Record<string, number>);
    const activeReactionTypes = localizedCommentOptions.filter((item) => reactionCounts[item.value]);
    const visibleReactionTypes = showMoreCommentReactions[row.id] ? activeReactionTypes : activeReactionTypes.slice(0, 3);
    return <div key={row.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, minWidth: 0, marginTop: depth ? 9 : 11, marginLeft: depth ? 13 : 0, paddingLeft: depth ? 10 : 0, borderLeft: depth ? '2px solid #DCE8FF' : 0 }}>
      {avatar(row)}
      <div style={{ minWidth: 0, flex: 1, padding: '8px 10px', borderRadius: '5px 14px 14px 14px', background: depth ? 'linear-gradient(135deg,#F8FAFF,#F2F7FF)' : '#FFFFFF', border: '1px solid #E8ECF7' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <button type="button" onClick={() => person?.id && navigate('/profile/' + encodeURIComponent(person.id))} style={{ minWidth: 0, padding: 0, border: 0, background: 'transparent', color: '#36456A', font: 'inherit', fontSize: 11, fontWeight: 850, textAlign: 'left', overflowWrap: 'anywhere', cursor: 'pointer' }}>{name}</button>
          <small style={{ color: '#929AB0', fontSize: 9, overflowWrap: 'anywhere' }}>{new Date(row.created_at).toLocaleString(language === 'ur' ? 'ur-PK' : 'en-PK')}</small>
          <div style={{ position: 'relative', marginLeft: 'auto', flexShrink: 0 }}>
            {canDelete && <button type="button" aria-label={t('marketplaceCommentOptions')} onClick={() => setMenuId(menuId === row.id ? null : row.id)} style={{ width: 25, height: 25, border: 0, borderRadius: 8, background: '#F3F5FC', color: '#687493', fontSize: 16, cursor: 'pointer' }}>⋯</button>}
            {menuId === row.id && canDelete && <div role="menu" style={{ position: 'absolute', right: 0, top: 27, zIndex: 8, display: 'grid', gap: 3, minWidth: 92, padding: 5, border: '1px solid #E4E8F3', borderRadius: 10, background: '#FFFFFF', boxShadow: '0 8px 24px rgba(38,52,92,.14)' }}>
              {isMine && <button type="button" onClick={() => { setEditingId(row.id); setEditingText(row.content); setMenuId(null); }} style={{ ...button, border: 0, borderRadius: 7, textAlign: 'left' }}>{t('edit')}</button>}
              {canDelete && <button type="button" onClick={() => void deleteComment(row.id)} style={{ ...button, border: 0, borderRadius: 7, color: '#C2414B', textAlign: 'left' }}>{t('delete')}</button>}
            </div>}
          </div>
        </div>
        {isEditing ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 5 }}>
          <textarea value={editingText} onChange={(event) => setEditingText(event.target.value)} rows={2} style={{ flex: '1 1 140px', minWidth: 0, border: '1px solid #DFE6F5', borderRadius: 10, padding: 8, font: 'inherit', fontSize: 12 }} />
          <button type="button" onClick={() => void saveEdit(row.id)} style={button}>{t('save')}</button><button type="button" onClick={() => { setEditingId(null); setEditingText(''); }} style={button} >{t('cancel')}</button>
        </div> : <div style={{ marginTop: 3, color: '#26334D', fontSize: 12, lineHeight: 1.5, overflowWrap: 'anywhere' }}>{renderContent(row.content)}</div>}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 5, flexWrap: 'wrap' }}>
          <button type="button" aria-label={t('reactToComment')} aria-expanded={commentPickerId === row.id}
            onClick={() => setCommentPickerId(commentPickerId === row.id ? null : row.id)} disabled={saving}
            style={{ border: 0, padding: '3px 5px', borderRadius: 7, background: 'transparent', color: myCommentReaction ? '#5145A5' : '#687493', font: 'inherit', fontSize: 10, fontWeight: 750, cursor: 'pointer' }}>
            {myCommentReaction ? localizedCommentOptions.find((item) => item.value === myCommentReaction)?.emoji : '♡'} {t('react')}
          </button>
          {commentReactionTotal > 0 && <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minWidth: 0, fontSize: 10, color: '#687493' }}>
            {visibleReactionTypes.map((item) => <span key={item.value} title={item.label} style={{ whiteSpace: 'nowrap' }}>{item.emoji} {reactionCounts[item.value]}</span>)}
            {activeReactionTypes.length > 3 && <button type="button" onClick={() => setShowMoreCommentReactions((current) => ({ ...current, [row.id]: !current[row.id] }))} style={{ border: 0, padding: '2px 4px', background: 'transparent', color: '#2563EB', font: 'inherit', fontSize: 10, fontWeight: 750, cursor: 'pointer' }}>{showMoreCommentReactions[row.id] ? 'Less' : t('more')}</button>}
            <span style={{ color: '#8A91A4' }}>{commentReactionTotal > 99 ? '99+' : commentReactionTotal}</span>
          </div>}
          <button type="button" onClick={() => startReply(row)} style={{ ...button, minHeight: 26, padding: '2px 9px', color: '#6254B2', background: 'linear-gradient(135deg,#F4F0FF,#EEF5FF)', borderColor: '#E5DDFB' }}>{'↩ ' + t('reply')}</button>
        </div>
        {replyAnchorId === row.id && replyToId && <div data-reply-composer-for={row.id}>{composer(replyText, setReplyText, () => void submitComment(replyToId), t('writeReply'), replyMention, () => { setReplyMention(null); setReplyMentionLabel(null); }, replyMentionLabel)}<button type="button" onClick={() => { setReplyToId(null); setReplyAnchorId(null); setReplyText(''); setReplyMention(null); setReplyMentionLabel(null); }} style={{ ...button, minHeight: 25, marginTop: 4, padding: '2px 9px' }}>{t('cancelReply')}</button></div>}
        {depth === 0 && (() => {
          const children = childrenOf(row.id);
          const visible = expandedThreads[row.id] ? children : children.slice(0, 2);
          return children.length ? <div style={{ marginTop: 2 }}>{visible.map((child) => renderComment(child, 1))}{children.length > 2 && <button type="button" onClick={() => setExpandedThreads((current) => ({ ...current, [row.id]: !current[row.id] }))} style={{ ...button, marginTop: 6, marginLeft: 12, minHeight: 27, color: '#2563EB' }}>{expandedThreads[row.id] ? t('hideReplies') : `${t('seeMoreRepliesCount')} (${children.length - 2})`}</button>}</div> : null;
        })()}
      </div>
    </div>;
  };

  return <section aria-label={t('marketplaceSocialLabel')} style={{ marginTop: 11, paddingTop: 10, borderTop: '1px solid #EEEAF6' }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 7 }}>
      <div style={{ position: 'relative' }}>
        <button type="button" style={{ ...button, background: myReaction ? 'linear-gradient(135deg,#EEF2FF,#FCE7F3)' : button.background, color: myReaction ? '#5145A5' : button.color }} aria-haspopup="true" aria-expanded={pickerOpen} onClick={() => setPickerOpen((value) => !value)} disabled={saving}>
          {myReaction ? localizedOptions.find((item) => item.value === myReaction)?.emoji : '♡'} {myReaction ? localizedOptions.find((item) => item.value === myReaction)?.label : t('react')}{total ? ` · ${total}` : ''}
        </button>
      </div>
      <button type="button" style={button} onClick={() => setExpanded((value) => !value)} aria-expanded={expanded}>💬 {t('viewComments')}{comments.length ? ` · ${comments.length > 99 ? '99+' : comments.length}` : ''}</button>
    </div>
    {expanded && <div style={{ marginTop: 10, padding: 10, border: '1px solid #E8E2F4', borderRadius: 15, background: 'linear-gradient(145deg,#FFFFFF,#F8F6FF 58%,#F1F7FF)' }}>
      <div style={{ display: 'grid', gap: 3, maxHeight: 360, overflowY: 'auto', overscrollBehavior: 'contain', paddingRight: 2 }}>
        {loading ? <p style={{ margin: 0, color: '#77718C', fontSize: 11 }}>{t('loadingComments')}</p> : roots.length ? roots.map((row) => renderComment(row, 0)) : <div style={{ padding: '15px 8px', textAlign: 'center', color: '#827A9D', fontSize: 11 }}>{t('startListingConversation')}</div>}
      </div>
      {composer(comment, setComment, () => void submitComment(null), t('writeComment'))}
      {error && <p role="alert" style={{ margin: '7px 2px 0', color: '#B42318', fontSize: 11 }}>{error}</p>}
    </div>}
    <ReactionPickerModal open={pickerOpen} title={t('reactToListing')} options={localizedOptions} selected={myReaction}
      onClose={() => setPickerOpen(false)} onSelect={(value) => void react(value as Reaction)} disabled={saving} />
    <ReactionPickerModal open={Boolean(commentPickerId)} title={t('reactToComment')} options={localizedCommentOptions}
      selected={commentPickerId ? commentReactions.find((row) => row.comment_id === commentPickerId && row.profile_id === profileId)?.reaction ?? null : null}
      onClose={() => setCommentPickerId(null)} onSelect={(value) => { const target = commentPickerId; if (target) void reactToComment(target, value as CommentReaction); }} disabled={saving} />
  </section>;
}
