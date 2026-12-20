import { useEffect, useState } from 'react';
import { PostFeed } from '../../features/posts/components/PostFeed';
import { supabase } from '../../lib/supabase/client';
import { navigate } from '../navigationHistory';

interface HomePageProps { profileId: string; }

type NotificationTarget = { postId: string | null; commentId: string | null };

function readNotificationTarget(): NotificationTarget {
  const params = new URLSearchParams(window.location.search);
  let postId = params.get('post');
  let commentId = params.get('comment');
  if ((!postId || !commentId) && window.sessionStorage) {
    try {
      const stored = JSON.parse(window.sessionStorage.getItem('work-social:notification-target') ?? 'null') as { postId?: string | null; commentId?: string | null } | null;
      postId ??= stored?.postId ?? null;
      commentId ??= stored?.commentId ?? null;
    } catch {
      // Ignore malformed stale target state.
    }
  }
  return { postId, commentId };
}

async function focusNotificationTarget(target: NotificationTarget) {
  if (!target.postId) return;

  const { data: post } = await supabase.from('posts').select('id, content').eq('id', target.postId).maybeSingle();
  const { data: comment } = target.commentId
    ? await supabase.from('post_comments').select('id, content, created_at, profile_id').eq('id', target.commentId).maybeSingle()
    : { data: null };
  const profileId = comment?.profile_id;
  const { data: commentProfile } = profileId
    ? await supabase.from('profiles').select('display_name, username').eq('id', profileId).maybeSingle()
    : { data: null };

  const findAndFocus = () => {
    const postText = (post?.content ?? '').trim();
    const candidates = Array.from(document.querySelectorAll('article'));
    const article = candidates.find((node) => {
      if (!postText) return false;
      const text = node.textContent ?? '';
      return text.includes(postText);
    });
    if (!article) return false;

    article.scrollIntoView({ behavior: 'smooth', block: 'start' });
    article.setAttribute('data-notification-target', 'post');

    if (!target.commentId || !comment?.content) return true;

    const buttons = Array.from(article.querySelectorAll('button'));
    const commentsButton = buttons.find((button) => /comments/i.test(button.textContent ?? ''));
    if (commentsButton && !/close comments/i.test(commentsButton.textContent ?? '')) commentsButton.click();

    const commentText = comment.content.trim();
    const authorText = (commentProfile?.display_name ?? commentProfile?.username ?? '').trim();
    const timeText = comment.created_at ? new Date(comment.created_at).toLocaleString() : '';
    const commentNodes = Array.from(article.querySelectorAll('div')).filter((node) => {
      const text = (node.textContent ?? '').trim();
      if (!text.includes(commentText)) return false;
      if (authorText && !text.includes(authorText)) return false;
      return !timeText || text.includes(timeText);
    });
    const targetNode = commentNodes.sort((a, b) => a.textContent!.length - b.textContent!.length)[0];
    if (targetNode) {
      targetNode.setAttribute('data-notification-target', 'comment');
      targetNode.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return true;
  };

  for (let attempt = 0; attempt < 20; attempt += 1) {
    if (findAndFocus()) {
      window.history.replaceState({}, '', `/?post=${encodeURIComponent(target.postId)}${target.commentId ? `&comment=${encodeURIComponent(target.commentId)}` : ''}`);
      window.sessionStorage.removeItem('work-social:notification-target');
      return;
    }
    await new Promise((resolve) => window.setTimeout(resolve, 150));
  }
}

export function HomePage({ profileId }: HomePageProps) {
  const [refreshKey] = useState(0);
  const sharedPageUrl = (() => {
    const raw = new URLSearchParams(window.location.search).get('sharePage');
    if (!raw) return '';
    try { const parsed = new URL(raw); return parsed.origin === window.location.origin && /^\/pages\/[^/]+\/?$/.test(parsed.pathname) ? parsed.toString() : ''; }
    catch { return ''; }
  })();
  useEffect(() => {
    const target = readNotificationTarget();
    if (!target.postId) return;
    void focusNotificationTarget(target);
  }, []);

  return (
    <main style={{ width: '100%', maxWidth: '100%', minWidth: 0, boxSizing: 'border-box', padding: '12px 0 96px', overflowX: 'hidden' }}>
      <style>{`
        .home-page-title {
          margin: 0;
          font-size: clamp(24px, 4vw, 30px);
          line-height: 1.05;
          font-weight: 750;
          letter-spacing: -.03em;
          color: #111827;
          background: none;
          -webkit-text-fill-color: currentColor;
          text-shadow: none;
        }
        .home-page-glass { border:1px solid rgba(37,99,235,.18)!important; background:linear-gradient(125deg,rgba(255,255,255,.98),rgba(239,248,255,.94) 62%,rgba(236,254,255,.90))!important; box-shadow:0 12px 30px rgba(37,99,235,.09),0 2px 8px rgba(15,23,42,.035),inset 0 1px 0 rgba(255,255,255,.98)!important; backdrop-filter:blur(14px); -webkit-backdrop-filter:blur(14px); transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease,filter .16s ease; -webkit-tap-highlight-color:transparent; }
        .home-page-glass:active { transform:scale(.985) translateY(1px); border-color:rgba(37,99,235,.48)!important; box-shadow:inset 0 2px 8px rgba(37,99,235,.10),0 0 0 2px rgba(0,229,255,.12),0 6px 16px rgba(37,99,235,.13)!important; filter:saturate(1.08); }
        @media(prefers-reduced-motion:reduce){.home-page-glass{transition:none!important}}
      `}</style>
      <div style={{ width: '100%', maxWidth: 760, minWidth: 0, margin: '0 auto', padding: '0 12px', boxSizing: 'border-box' }}>
        <header style={{ marginBottom: 12, padding: '0 2px' }}>
          <h1 className="home-page-title">Home</h1>
        </header>
        <nav aria-label="Social shortcuts" style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 12px', padding: '0 2px' }}>
          <button type="button" onClick={() => navigate('/pages')} aria-label="Open Pages" className="home-page-glass" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 40, padding: '7px 12px', border: '1px solid rgba(37,99,235,.18)', borderRadius: 12, background: 'linear-gradient(135deg,rgba(239,246,255,.96),rgba(236,254,255,.88))', color: '#1D4ED8', boxShadow: '0 4px 14px rgba(37,99,235,.07)', fontSize: 13, lineHeight: 1, fontWeight: 700, cursor: 'pointer' }}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="#D4A017" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 21V4"/><path d="M5 4c5-3 9 3 14 0v11c-5 3-9-3-14 0"/></svg>
            <span>Pages</span>
          </button>
        </nav>
        <button type="button" onClick={() => navigate(sharedPageUrl ? '/create-post?sharePage=' + encodeURIComponent(sharedPageUrl) : '/create-post')} aria-label="Create a post" className="home-page-glass" style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 66, padding: '10px 14px', border: '1px solid rgba(37,99,235,.16)', borderRadius: 18, background: 'linear-gradient(120deg,rgba(255,255,255,.98),rgba(240,249,255,.92))', boxShadow: '0 10px 26px rgba(37,99,235,.075),inset 0 1px 0 rgba(255,255,255,.95)', backdropFilter: 'blur(12px)', textAlign: 'left', cursor: 'pointer' }}><span aria-hidden="true" style={{ width: 42, height: 42, flexShrink: 0, display: 'grid', placeItems: 'center', borderRadius: 13, background: 'linear-gradient(145deg,#EFF6FF,#ECFEFF)', color: '#2563EB', boxShadow: '0 4px 12px rgba(0,180,220,.12)', fontSize: 23, fontWeight: 750 }}>＋</span><span style={{ flex: 1, minWidth: 0 }}><strong style={{ display: 'block', color: '#111827', fontSize: 14, fontWeight: 800 }}>Create a post</strong><small style={{ display: 'block', marginTop: 3, color: '#6B7280', fontSize: 12 }}>Share an update with your community</small></span><span aria-hidden="true" style={{ color: '#2563EB', fontSize: 20, fontWeight: 700 }}>→</span></button>
        <div className="home-post-feed" style={{ marginTop: 14 }}>
          <PostFeed refreshKey={refreshKey} profileId={profileId} scope="public" />
        </div>
      </div>
    </main>
  );
}
