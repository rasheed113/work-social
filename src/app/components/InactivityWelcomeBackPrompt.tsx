import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase/client';
import {
  getInactivityReminderDecision,
  LAST_ACTIVE_METADATA_KEY,
} from '../inactivityWelcomeBack';

const ACTIVITY_HEARTBEAT_MS = 15 * 60 * 1000;

type Props = {
  userId: string;
  displayName: string;
};

export function InactivityWelcomeBackPrompt({ userId, displayName }: Props) {
  const [visible, setVisible] = useState(false);
  const observerRef = useRef<MutationObserver | null>(null);
  const queuedRef = useRef(false);
  const syncingRef = useRef(false);

  useEffect(() => {
    let active = true;

    const revealWhenOtherPromptsClose = () => {
      if (!active || !queuedRef.current) return;
      if (!document.querySelector('.ws-install-backdrop')) {
        queuedRef.current = false;
        observerRef.current?.disconnect();
        observerRef.current = null;
        setVisible(true);
        return;
      }
      if (!observerRef.current) {
        observerRef.current = new MutationObserver(() => {
          if (!document.querySelector('.ws-install-backdrop')) {
            revealWhenOtherPromptsClose();
          }
        });
        observerRef.current.observe(document.body, { childList: true, subtree: true });
      }
    };

    const syncActivity = async (checkForReminder: boolean) => {
      if (!active || syncingRef.current || document.visibilityState !== 'visible') return;
      syncingRef.current = true;
      try {
        const { data, error } = await supabase.auth.getUser();
        if (!active || error || !data.user || data.user.id !== userId) return;

        const user = data.user;
        const metadata = user.user_metadata ?? {};
        const lastActiveAt = typeof metadata[LAST_ACTIVE_METADATA_KEY] === 'string'
          ? metadata[LAST_ACTIVE_METADATA_KEY]
          : null;
        const now = Date.now();

        if (checkForReminder) {
          const decision = getInactivityReminderDecision({
            createdAt: user.created_at,
            lastActiveAt,
            now,
          });
          if (decision.shouldShow) {
            queuedRef.current = true;
            revealWhenOtherPromptsClose();
          }
        }

        await supabase.auth.updateUser({
          data: {
            ...metadata,
            [LAST_ACTIVE_METADATA_KEY]: new Date(now).toISOString(),
          },
        });
      } finally {
        syncingRef.current = false;
      }
    };

    void syncActivity(true);

    const onVisible = () => {
      if (document.visibilityState === 'visible') void syncActivity(true);
    };
    document.addEventListener('visibilitychange', onVisible);
    const heartbeat = window.setInterval(() => {
      if (document.visibilityState === 'visible') void syncActivity(false);
    }, ACTIVITY_HEARTBEAT_MS);

    return () => {
      active = false;
      window.clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', onVisible);
      observerRef.current?.disconnect();
      observerRef.current = null;
    };
  }, [userId]);

  if (!visible) return null;

  return (
    <div className="ws-install-backdrop ws-welcome-backdrop" role="presentation">
      <section className="ws-install-card ws-welcome-card" role="dialog" aria-modal="true" aria-labelledby="ws-welcome-title">
        <div className="ws-prompt-art ws-welcome-art" aria-hidden="true">
          <span className="ws-prompt-orbit ws-prompt-orbit-one" />
          <span className="ws-prompt-orbit ws-prompt-orbit-two" />
          <span className="ws-prompt-symbol">✦</span>
          <span className="ws-prompt-spark ws-prompt-spark-one">✧</span>
          <span className="ws-prompt-spark ws-prompt-spark-two">✦</span>
        </div>
        <p className="ws-install-eyebrow ws-welcome-eyebrow">YOUR WORKSPACE MISSED YOU</p>
        <h2 id="ws-welcome-title">Welcome Back, {displayName || 'there'}! 👋</h2>
        <p className="ws-install-copy">We've missed having you around! Stay connected with Work Social — your space to manage work smarter, keep your progress organized, and stay connected with your community.</p>
        <div className="ws-welcome-highlights">
          <span><i aria-hidden="true">✦</i><b>Save your work.</b></span>
          <span><i aria-hidden="true">▥</i><b>Monitor your progress smartly.</b></span>
          <span><i aria-hidden="true">◎</i><b>Connect, communicate, and grow with your community.</b></span>
        </div>
        <p className="ws-welcome-footnote">Your work journey deserves to stay organized and connected.</p>
        <button className="ws-install-primary ws-welcome-primary" type="button" onClick={() => setVisible(false)}>
          Explore Work Social <span aria-hidden="true">→</span>
        </button>
        <button className="ws-install-later" type="button" onClick={() => setVisible(false)}>Maybe Later</button>
      </section>
    </div>
  );
}
