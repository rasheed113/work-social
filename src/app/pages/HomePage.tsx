import { useEffect, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageProvider';
import { PostFeed } from '../../features/posts/components/PostFeed';
import { HomeContactsStrip } from '../components/HomeContactsStrip';
import { supabase } from '../../lib/supabase/client';
import { navigate } from '../navigationHistory';
import './home-premium-2027.css';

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
  const { t } = useLanguage();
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
    <main className="ws-home-page">
      <div className="ws-home-shell">
        <header className="ws-home-header">
          <div className="ws-home-heading">
            <span className="ws-home-eyebrow">WORK SOCIAL</span>
            <h1>{t('home')}</h1>
            <p>{t('homeDescription')}</p>
          </div>
          <nav className="ws-home-shortcuts" aria-label={t('socialShortcuts')}>
            <button type="button" onClick={() => navigate('/pages')} aria-label={t('explorePages')} className="ws-home-pages-shortcut">
              <span className="ws-home-pages-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 21V4" /><path d="M5 4c5-3 9 3 14 0v11c-5 3-9-3-14 0" />
                  <path d="M9 9.5c2 .2 3.6 1.1 5.2 1.1" />
                </svg>
              </span>
              <span className="ws-home-pages-copy"><strong>Pages</strong><small>{t('exploreCommunities')}</small></span>
              <span className="ws-home-pages-arrow" aria-hidden="true">↗</span>
            </button>
          </nav>
        </header>

        <HomeContactsStrip profileId={profileId} />

        <button
          type="button"
          onClick={() => navigate(sharedPageUrl ? '/create-post?sharePage=' + encodeURIComponent(sharedPageUrl) : '/create-post')}
          aria-label={t('createPost')}
          className="ws-home-composer-entry"
        >
          <span className="ws-home-composer-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 4v16M4 12h16" />
              <path d="M18.5 5.5 20 4" />
            </svg>
          </span>
          <span className="ws-home-composer-copy">
            <span className="ws-home-composer-kicker">{t('shareWithCommunity')}</span>
            <strong>{t('createPost')}</strong>
            <small>{t('createPostDescription')}</small>
          </span>
          <span className="ws-home-composer-arrow" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </span>
        </button>

        <section className="ws-home-feed-section" aria-label={t('communityFeed')}>
          <div className="ws-home-feed-heading">
            <div>
              <h2>{t('communityFeed')}</h2>
              <p>{t('seeWhatPeopleShare')}</p>
            </div>
            <span className="ws-home-feed-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H18a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6.5A2.5 2.5 0 0 1 4 17.5z" />
                <path d="M4 7h16M8 11h8M8 15h5" />
              </svg>
            </span>
          </div>
          <div className="home-post-feed">
            <PostFeed refreshKey={refreshKey} profileId={profileId} scope="public" />
          </div>
        </section>
      </div>
    </main>
  );
}
