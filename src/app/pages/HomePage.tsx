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
          --ws-canvas: #e8eeec;
          --ws-glass: rgba(255, 253, 248, .82);
          --ws-glass-strong: rgba(255, 254, 250, .94);
          --ws-ink: #29343a;
          --ws-muted: #74817f;
          --ws-amber: #c99a62;
          --ws-amber-deep: #a8794d;
          --ws-coral: #cf987e;
          --ws-teal: #719d96;
          --ws-line: rgba(142, 151, 139, .25);
          --ws-shadow: 0 14px 36px rgba(76, 79, 68, .09), 0 3px 10px rgba(76,79,68,.035);
          position: relative; isolation: isolate; min-height: 100%;
          color: var(--ws-ink);
          background:
            radial-gradient(ellipse at 50% 42%, rgba(255,255,255,.94) 0%, rgba(246,248,244,.66) 32%, transparent 66%),
            radial-gradient(ellipse at 8% 18%, rgba(130,174,166,.36), transparent 42%),
            radial-gradient(ellipse at 94% 82%, rgba(214,174,139,.28), transparent 43%),
            linear-gradient(145deg, #e6eeec 0%, #f2f1eb 48%, #e9e9e1 100%);
          background-attachment: local;
        }
        /* Galaxy-inspired abstract wallpaper: sculpted liquid forms, pearlescent highlights and layered depth. */
        .ws-home-amber::before,.ws-home-amber::after {
          content:''; position:absolute; z-index:-1; pointer-events:none;
          will-change:transform; transform-style:preserve-3d;
        }
        .ws-home-amber::before {
          width:min(116vw,900px); height:clamp(300px,48vw,510px);
          top:-13%; left:-34%;
          border-radius:42% 58% 63% 37% / 48% 38% 62% 52%;
          transform:rotate(-17deg);
          background:
            radial-gradient(ellipse at 27% 23%,rgba(255,255,255,.96) 0%,rgba(255,255,255,.48) 13%,transparent 34%),
            radial-gradient(ellipse at 72% 78%,rgba(82,139,135,.44),transparent 39%),
            linear-gradient(128deg,rgba(194,220,213,.96) 2%,rgba(133,178,169,.92) 27%,rgba(218,231,222,.96) 48%,rgba(248,244,231,.88) 69%,rgba(177,205,197,.9) 100%);
          border:1px solid rgba(255,255,255,.56);
          box-shadow:inset 22px 24px 48px rgba(255,255,255,.56),inset -24px -30px 54px rgba(75,112,108,.16),0 28px 70px rgba(76,111,106,.13);
          opacity:.88; filter:drop-shadow(0 18px 34px rgba(80,112,105,.10));
        }
        .ws-home-amber::after {
          width:min(122vw,980px); height:clamp(340px,54vw,590px);
          top:23%; right:-48%;
          border-radius:59% 41% 38% 62% / 42% 57% 43% 58%;
          transform:rotate(-23deg);
          background:
            radial-gradient(ellipse at 25% 20%,rgba(255,255,255,.98) 0%,rgba(255,255,255,.42) 12%,transparent 31%),
            radial-gradient(ellipse at 66% 70%,rgba(194,143,112,.40),transparent 42%),
            linear-gradient(138deg,rgba(250,247,236,.95) 0%,rgba(226,218,198,.93) 22%,rgba(199,183,157,.90) 39%,rgba(224,205,181,.96) 57%,rgba(239,230,211,.92) 74%,rgba(169,199,190,.84) 100%);
          border:1px solid rgba(255,255,255,.66);
          box-shadow:inset 25px 22px 54px rgba(255,255,255,.64),inset -28px -34px 62px rgba(119,103,81,.13),0 32px 76px rgba(125,105,82,.12);
          opacity:.74; filter:drop-shadow(0 20px 38px rgba(112,105,89,.10));
        }
        @media(max-width:600px) {
          .ws-home-amber::before { width:145vw;height:360px;top:-5%;left:-55%; }
          .ws-home-amber::after { width:150vw;height:420px;top:29%;right:-73%; }
        }
        @media(prefers-reduced-motion:reduce) {
          .ws-home-amber::before,.ws-home-amber::after { will-change:auto; }
        }
        .ws-home-amber .ws-home-content {
          position:relative; width:100%; max-width:760px; min-width:0;
          margin:0 auto; padding:0 12px; box-sizing:border-box;
        }
        .ws-home-amber .ws-home-header {
          display:flex; align-items:center; justify-content:space-between; gap:12px;
          margin:0 0 14px; padding:12px 14px 13px;
          border:1px solid rgba(255,255,255,.72); border-radius:20px;
          background:linear-gradient(125deg,rgba(255,255,255,.68),rgba(255,248,237,.58) 65%,rgba(229,240,234,.62));
          box-shadow:0 8px 24px rgba(79,83,72,.055),inset 0 1px 0 rgba(255,255,255,.92);
          backdrop-filter:blur(18px); -webkit-backdrop-filter:blur(18px);
        }
        .ws-home-amber .home-page-title {
          margin:0; color:#29343a; font-size:clamp(25px,4vw,30px);
          line-height:1.08; font-weight:780; letter-spacing:-.045em;
        }
        .ws-home-amber .ws-home-header p {
          margin:4px 0 0; color:var(--ws-muted); font-size:11px;
          font-weight:550; letter-spacing:.015em;
        }
        .ws-home-amber .ws-home-shortcuts {
          display:flex; align-items:center; gap:8px; margin:0 0 12px; padding:0 2px;
        }
        .ws-home-amber .home-page-glass {
          border:1px solid rgba(190,151,99,.30)!important;
          background:linear-gradient(135deg,rgba(255,255,255,.88),rgba(255,244,226,.82) 62%,rgba(234,243,237,.82))!important;
          color:#875b2d!important; box-shadow:0 7px 18px rgba(115,91,60,.075),inset 0 1px 0 #fff!important;
          backdrop-filter:blur(14px); -webkit-backdrop-filter:blur(14px);
          transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease;
          -webkit-tap-highlight-color:transparent;
        }
        .ws-home-amber .home-page-glass:active {
          transform:scale(.985) translateY(1px); border-color:rgba(201,139,61,.58)!important;
          box-shadow:inset 0 2px 7px rgba(189,121,48,.12),0 5px 14px rgba(115,91,60,.10)!important;
        }
        .ws-home-amber .ws-home-composer {
          position:relative; display:flex; align-items:center; gap:12px; width:100%;
          min-height:72px; padding:11px 14px; box-sizing:border-box;
          border:1px solid rgba(255,255,255,.82); border-radius:21px;
          background:linear-gradient(112deg,rgba(255,255,255,.92),rgba(255,247,235,.86) 63%,rgba(232,242,236,.88));
          box-shadow:0 13px 30px rgba(90,82,65,.085),inset 0 1px 0 rgba(255,255,255,.98),inset 0 -1px 0 rgba(180,151,111,.08);
          backdrop-filter:blur(18px); -webkit-backdrop-filter:blur(18px);
          text-align:left; cursor:pointer; overflow:hidden;
        }
        .ws-home-amber .ws-home-composer::before {
          content:''; position:absolute; inset:0 auto 0 0; width:3px;
          background:linear-gradient(180deg,#e8b46c,#d78c68 55%,#81a99f);
        }
        .ws-home-amber .ws-home-composer-icon {
          display:grid; flex:0 0 44px; width:44px; height:44px; place-items:center;
          border:1px solid rgba(206,157,93,.28); border-radius:15px;
          background:linear-gradient(145deg,#fff5e5,#f2dfc4);
          color:#a96f31; box-shadow:inset 0 1px 0 #fff,0 5px 14px rgba(151,111,62,.12);
          font-size:23px; font-weight:650;
        }
        .ws-home-amber .ws-home-composer-copy { flex:1; min-width:0; }
        .ws-home-amber .ws-home-composer-copy strong { display:block;color:#303a3e;font-size:14px;font-weight:760;letter-spacing:-.015em; }
        .ws-home-amber .ws-home-composer-copy small { display:block;margin-top:3px;color:#788581;font-size:11px; }
        .ws-home-amber .ws-home-composer-arrow { color:#b17a3e;font-size:20px;font-weight:700; }
        .ws-home-amber .ws-home-feed-heading {
          display:flex;align-items:center;gap:9px;margin:21px 3px 12px;color:#344047;
        }
        .ws-home-amber .ws-home-feed-heading::before {
          content:'';width:7px;height:7px;border-radius:50%;background:linear-gradient(135deg,#e2a75c,#79a59b);
          box-shadow:0 0 0 4px rgba(211,166,103,.12);
        }
        .ws-home-amber .ws-home-feed-heading h2 { margin:0;font-size:15px;line-height:1.25;font-weight:780;letter-spacing:-.025em; }
        .ws-home-amber .ws-home-feed-heading span { margin-left:auto;color:#84908e;font-size:10px;font-weight:600; }
        .ws-home-amber .ws-post-feed { --ws-post-blue:#b97835;--ws-post-cyan:#719d96;--ws-post-line:rgba(166,151,126,.30); }
        .ws-home-amber .ws-post-feed article {
          border:1px solid rgba(255,255,255,.86)!important;border-radius:21px!important;
          background:linear-gradient(145deg,rgba(255,255,255,.93),rgba(255,249,239,.88) 58%,rgba(235,243,237,.88))!important;
          box-shadow:0 14px 34px rgba(84,79,65,.085),0 3px 9px rgba(43,54,53,.035),inset 0 1px 0 rgba(255,255,255,.98)!important;
          backdrop-filter:blur(15px);-webkit-backdrop-filter:blur(15px);
          transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease;
        }
        .ws-home-amber .ws-post-feed article:active {
          transform:scale(.992) translateY(1px);border-color:rgba(205,151,83,.52)!important;
          box-shadow:inset 0 2px 7px rgba(189,121,48,.08),0 7px 18px rgba(92,83,65,.10)!important;
        }
        .ws-home-amber .ws-post-feed article>header { border-bottom-color:rgba(166,157,137,.25)!important; }
        .ws-home-amber .ws-post-feed article>footer { border-top-color:rgba(166,157,137,.25)!important; }
        .ws-home-amber .ws-post-feed article button:focus-visible,.ws-home-amber .ws-home-shortcuts button:focus-visible,.ws-home-amber .ws-home-composer:focus-visible {
          outline:3px solid rgba(111,158,152,.42);outline-offset:2px;
        }
        .ws-home-amber .ws-post-feed article [role="menu"],.ws-home-amber .ws-post-feed article [role="listbox"] {
          border-color:rgba(166,157,137,.38)!important;border-radius:15px!important;
          background:linear-gradient(145deg,rgba(255,255,255,.98),rgba(255,246,231,.97))!important;
          box-shadow:0 16px 36px rgba(78,70,55,.16),inset 0 1px 0 #fff!important;
          backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);
        }
        .ws-home-amber [role="dialog"]>div {
          border-color:rgba(166,157,137,.36)!important;
          box-shadow:0 22px 56px rgba(55,55,45,.20),inset 0 1px 0 rgba(255,255,255,.94)!important;
        }
        @media(max-width:420px) {
          .ws-home-amber .ws-home-content{padding-left:10px;padding-right:10px}
          .ws-home-amber .ws-home-header{padding:11px 12px;margin-bottom:12px}
          .ws-home-amber .ws-home-composer{min-height:66px;padding:9px 12px;border-radius:18px}
          .ws-home-amber .ws-post-feed article{padding:12px!important;border-radius:18px!important}
        }
        @media(prefers-reduced-motion:reduce) {
          .ws-home-amber .home-page-glass,.ws-home-amber .ws-post-feed article{transition:none!important}
        }
        @supports not ((backdrop-filter:blur(1px))) {
          .ws-home-amber .ws-home-header,.ws-home-amber .home-page-glass,.ws-home-amber .ws-home-composer,.ws-home-amber .ws-post-feed article{backdrop-filter:none}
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
