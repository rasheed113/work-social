import { useEffect, useState } from 'react';
import { CreatePostForm } from '../../features/posts/components/CreatePostForm';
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
  const [refreshKey, setRefreshKey] = useState(0);
  const sharedPageUrl = (() => {
    const raw = new URLSearchParams(window.location.search).get('sharePage');
    if (!raw) return '';
    try { const parsed = new URL(raw); return parsed.origin === window.location.origin && /^\/pages\/[^/]+\/?$/.test(parsed.pathname) ? parsed.toString() : ''; }
    catch { return ''; }
  })();
  const initialShareContent = sharedPageUrl ? 'Sharing this Page on Work Social:\n' + sharedPageUrl : '';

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
        .home-post-feed > section > h2 {
          position: relative;
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 0 0 10px;
          padding: 2px 0 2px 10px;
          min-height: 28px;
          box-sizing: border-box;
          border: 0;
          border-left: 3px solid #2563EB;
          border-radius: 0;
          background: transparent;
          color: #111827;
          font-size: 15px;
          line-height: 1;
          font-weight: 750;
          letter-spacing: -.01em;
          text-shadow: none;
          box-shadow: none;
          overflow: hidden;
        }
        .home-post-feed > section > h2::before {
          content: '';
          display: none;
        }
        @media (max-width: 767px) {
          .home-post-feed > section > h2 { margin-bottom: 8px; padding: 2px 0 2px 9px; font-size: 14px; }
        }
      `}</style>
      <div style={{ width: '100%', maxWidth: 760, minWidth: 0, margin: '0 auto', padding: '0 12px', boxSizing: 'border-box' }}>
        <header style={{ marginBottom: 12, padding: '0 2px' }}>
          <h1 className="home-page-title">Home</h1>
        </header>
        <nav aria-label="Social shortcuts" style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 12px', padding: '0 2px' }}>
          <button type="button" onClick={() => navigate('/pages')} aria-label="Open Pages" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 40, padding: '7px 12px', border: '1px solid #DBEAFE', borderRadius: 10, background: '#EFF6FF', color: '#1D4ED8', fontSize: 13, lineHeight: 1, fontWeight: 700, cursor: 'pointer' }}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="#D4A017" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 21V4"/><path d="M5 4c5-3 9 3 14 0v11c-5 3-9-3-14 0"/></svg>
            <span>Pages</span>
          </button>
        </nav>
        <CreatePostForm profileId={profileId} initialContent={initialShareContent} onCreated={() => { setRefreshKey((key) => key + 1); if (new URLSearchParams(window.location.search).has('sharePage')) window.history.replaceState(window.history.state, '', '/'); }} />
        <div className="home-post-feed" style={{ marginTop: 14 }}>
          <PostFeed refreshKey={refreshKey} profileId={profileId} scope="public" />
        </div>
      </div>
    </main>
  );
}
