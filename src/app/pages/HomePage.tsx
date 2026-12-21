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
    <main className="ws-home-amber" style={{ width: '100%', maxWidth: '100%', minWidth: 0, boxSizing: 'border-box', padding: '14px 0 96px', overflowX: 'hidden' }}>
      <style>{`
        .ws-home-amber {
          --ws-home-ink: #27313a;
          --ws-home-muted: #71808a;
          --ws-home-amber: #d99a42;
          --ws-home-amber-deep: #bd7930;
          --ws-home-teal: #6f9e98;
          --ws-home-line: rgba(148, 151, 143, .24);
          position: relative;
          isolation: isolate;
          color: var(--ws-home-ink);
          background:
            radial-gradient(ellipse at 96% 22%, rgba(244, 190, 123, .19), transparent 42%),
            radial-gradient(ellipse at 4% 0%, rgba(130, 169, 161, .14), transparent 38%);
        }
        .ws-home-amber::before {
          content: '';
          position: absolute;
          z-index: -1;
          pointer-events: none;
          inset: 0 0 auto;
          height: 360px;
          background: linear-gradient(145deg, rgba(237, 242, 236, .56), rgba(255, 248, 237, .26) 55%, transparent);
          mask-image: linear-gradient(to bottom, #000 0%, transparent 100%);
        }
        .ws-home-amber .ws-home-content {
          width: 100%;
          max-width: 760px;
          min-width: 0;
          margin: 0 auto;
          padding: 0 12px;
          box-sizing: border-box;
        }
        .ws-home-amber .home-page-title {
          margin: 0;
          color: #29343a;
          font-size: clamp(25px, 4vw, 30px);
          line-height: 1.08;
          font-weight: 780;
          letter-spacing: -.045em;
        }
        .ws-home-amber .ws-home-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin: 0 0 14px;
          padding: 0 3px;
        }
        .ws-home-amber .ws-home-header p {
          margin: 4px 0 0;
          color: var(--ws-home-muted);
          font-size: 11px;
          font-weight: 550;
          letter-spacing: .015em;
        }
        .ws-home-amber .ws-home-shortcuts {
          display: flex;
          align-items: center;
          gap: 8px;
          margin: 0 0 12px;
          padding: 0 2px;
        }
        .ws-home-amber .home-page-glass {
          border: 1px solid rgba(190, 151, 99, .24) !important;
          background: linear-gradient(135deg, rgba(255,255,255,.86), rgba(255,246,232,.82)) !important;
          color: #875b2d !important;
          box-shadow: 0 5px 15px rgba(115, 91, 60, .055), inset 0 1px 0 rgba(255,255,255,.96) !important;
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          transition: transform .16s ease, border-color .16s ease, box-shadow .16s ease;
          -webkit-tap-highlight-color: transparent;
        }
        .ws-home-amber .home-page-glass:active {
          transform: scale(.985) translateY(1px);
          border-color: rgba(201, 139, 61, .55) !important;
          box-shadow: inset 0 2px 7px rgba(189,121,48,.10), 0 5px 14px rgba(115,91,60,.10) !important;
        }
        .ws-home-amber .ws-home-composer {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          min-height: 68px;
          padding: 10px 13px;
          border: 1px solid rgba(159, 164, 151, .27);
          border-radius: 19px;
          background: linear-gradient(115deg, rgba(255,255,255,.91), rgba(255,248,237,.84) 72%, rgba(238,246,241,.83));
          box-shadow: 0 10px 26px rgba(93, 91, 75, .065), inset 0 1px 0 rgba(255,255,255,.98);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          text-align: left;
          cursor: pointer;
        }
        .ws-home-amber .ws-home-composer-icon {
          display: grid;
          flex: 0 0 43px;
          width: 43px;
          height: 43px;
          place-items: center;
          border: 1px solid rgba(206, 157, 93, .22);
          border-radius: 14px;
          background: linear-gradient(145deg, #fff4e2, #f4e5ce);
          color: #a96f31;
          box-shadow: inset 0 1px 0 rgba(255,255,255,.9), 0 4px 12px rgba(151,111,62,.09);
          font-size: 23px;
          font-weight: 650;
        }
        .ws-home-amber .ws-home-composer-copy { flex: 1; min-width: 0; }
        .ws-home-amber .ws-home-composer-copy strong { display:block; color:#303a3e; font-size:14px; font-weight:760; letter-spacing:-.015em; }
        .ws-home-amber .ws-home-composer-copy small { display:block; margin-top:3px; color:#7b8585; font-size:11px; }
        .ws-home-amber .ws-home-composer-arrow { color:#b17a3e; font-size:20px; font-weight:700; }
        .ws-home-amber .ws-home-feed-heading {
          display:flex; align-items:center; gap:8px;
          margin: 19px 2px 11px;
          color:#344047;
        }
        .ws-home-amber .ws-home-feed-heading h2 { margin:0; font-size:15px; line-height:1.25; font-weight:760; letter-spacing:-.025em; }
        .ws-home-amber .ws-home-feed-heading span { margin-left:auto; color:#84908e; font-size:10px; font-weight:600; }
        .ws-home-amber .ws-post-feed { --ws-post-blue:#bd853f; --ws-post-cyan:#80a9a0; --ws-post-line:rgba(166,157,137,.28); }
        .ws-home-amber .ws-post-feed article {
          border:1px solid rgba(167,157,137,.29)!important;
          border-radius:19px!important;
          background:linear-gradient(145deg,rgba(255,255,255,.94),rgba(255,249,239,.90) 64%,rgba(241,247,242,.88))!important;
          box-shadow:0 11px 28px rgba(92,83,65,.065),0 2px 7px rgba(43,54,53,.025),inset 0 1px 0 rgba(255,255,255,.98)!important;
          backdrop-filter:blur(14px);
          -webkit-backdrop-filter:blur(14px);
          transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease;
        }
        .ws-home-amber .ws-post-feed article:active {
          transform:scale(.992) translateY(1px);
          border-color:rgba(196,139,68,.48)!important;
          box-shadow:inset 0 2px 7px rgba(189,121,48,.08),0 6px 16px rgba(92,83,65,.09)!important;
        }
        .ws-home-amber .ws-post-feed article>header { border-bottom-color:rgba(166,157,137,.25)!important; }
        .ws-home-amber .ws-post-feed article>footer { border-top-color:rgba(166,157,137,.25)!important; }
        .ws-home-amber .ws-post-feed article button:not([style*="background: rgb(220, 38, 38)"]) {
          font-family:inherit;
        }
        .ws-home-amber .ws-post-feed article button:focus-visible,
        .ws-home-amber .ws-home-shortcuts button:focus-visible,
        .ws-home-amber .ws-home-composer:focus-visible {
          outline:3px solid rgba(111,158,152,.38);
          outline-offset:2px;
        }
        .ws-home-amber .ws-post-feed article [role="menu"],
        .ws-home-amber .ws-post-feed article [role="listbox"] {
          border-color:rgba(166,157,137,.34)!important;
          border-radius:15px!important;
          background:linear-gradient(145deg,rgba(255,255,255,.98),rgba(255,247,235,.97))!important;
          box-shadow:0 15px 34px rgba(78,70,55,.15),inset 0 1px 0 #fff!important;
          backdrop-filter:blur(16px);
          -webkit-backdrop-filter:blur(16px);
        }
        .ws-home-amber [role="dialog"] > div {
          border-color:rgba(166,157,137,.32)!important;
          box-shadow:0 20px 54px rgba(55,55,45,.19),inset 0 1px 0 rgba(255,255,255,.92)!important;
        }
        .ws-home-amber [role="dialog"] button:not([style*="background: rgb(220, 38, 38)"]) {
          font-family:inherit;
        }
        @media (max-width: 420px) {
          .ws-home-amber .ws-home-content { padding-left:10px; padding-right:10px; }
          .ws-home-amber .ws-home-header { margin-bottom:12px; }
          .ws-home-amber .ws-home-composer { min-height:64px; padding:9px 11px; border-radius:17px; }
          .ws-home-amber .ws-post-feed article { padding:12px!important; border-radius:17px!important; }
        }
        @media (prefers-reduced-motion: reduce) {
          .ws-home-amber .home-page-glass,.ws-home-amber .ws-post-feed article { transition:none!important; }
        }
        @supports not ((backdrop-filter: blur(1px))) {
          .ws-home-amber .home-page-glass,.ws-home-amber .ws-home-composer,.ws-home-amber .ws-post-feed article { backdrop-filter:none; }
        }
      `}</style>
      <div className="ws-home-content">
        <header className="ws-home-header">
          <div>
            <h1 className="home-page-title">Home</h1>
            <p>Your community, all in one place</p>
          </div>
        </header>
        <nav aria-label="Social shortcuts" className="ws-home-shortcuts">
          <button type="button" onClick={() => navigate('/pages')} aria-label="Open Pages" className="home-page-glass" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 40, padding: '7px 12px', borderRadius: 13, fontSize: 13, lineHeight: 1, fontWeight: 720, cursor: 'pointer' }}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="#BD853F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 21V4"/><path d="M5 4c5-3 9 3 14 0v11c-5 3-9-3-14 0"/></svg>
            <span>Pages</span>
          </button>
        </nav>
        <button type="button" onClick={() => navigate(sharedPageUrl ? '/create-post?sharePage=' + encodeURIComponent(sharedPageUrl) : '/create-post')} aria-label="Create a post" className="ws-home-composer home-page-glass">
          <span aria-hidden="true" className="ws-home-composer-icon">＋</span>
          <span className="ws-home-composer-copy"><strong>Create a post</strong><small>Share an update with your community</small></span>
          <span aria-hidden="true" className="ws-home-composer-arrow">→</span>
        </button>
        <div className="ws-home-feed-heading"><h2>Latest posts</h2><span>From your community</span></div>
        <div className="home-post-feed">
          <PostFeed refreshKey={refreshKey} profileId={profileId} scope="public" />
        </div>
      </div>
    </main>
  );
}
