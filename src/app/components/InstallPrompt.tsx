import { useEffect, useState } from 'react';

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

const SHARE_DISMISSED_KEY = 'work-social:community-share-dismissed';
const SHARE_SNOOZED_UNTIL_KEY = 'work-social:community-share-snoozed-until';
const SHARE_SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

function isIosDevice() {
  return /iPhone|iPad|iPod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function isRunningInstalled() {
  return window.matchMedia('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function shouldShowSharePrompt() {
  try {
    if (window.localStorage.getItem(SHARE_DISMISSED_KEY) === '1') return false;
    const snoozedUntil = Number(window.localStorage.getItem(SHARE_SNOOZED_UNTIL_KEY) || 0);
    return !Number.isFinite(snoozedUntil) || Date.now() >= snoozedUntil;
  } catch {
    // If storage is unavailable, show the prompt rather than silently suppressing it.
    return true;
  }
}

function snoozeSharePrompt() {
  try {
    window.localStorage.setItem(SHARE_SNOOZED_UNTIL_KEY, String(Date.now() + SHARE_SNOOZE_MS));
  } catch {
    // The prompt still closes for this visit when storage is unavailable.
  }
}

function markSharePromptSeen() {
  try {
    window.localStorage.setItem(SHARE_DISMISSED_KEY, '1');
  } catch {
    // The share prompt still closes for this visit when storage is unavailable.
  }
}

export function InstallPrompt() {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [shareVisible, setShareVisible] = useState(false);
  const [shareFeedback, setShareFeedback] = useState('');
  const ios = isIosDevice();

  useEffect(() => {
    const showCommunityShare = () => {
      setVisible(false);
      setShareVisible(shouldShowSharePrompt());
    };

    if (isRunningInstalled()) {
      showCommunityShare();
    } else {
      // A later visit gets another chance: choosing Maybe Later is never stored.
      setVisible(true);
    }

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
      setShowInstructions(false);
    };
    const onInstalled = () => {
      setInstallEvent(null);
      showCommunityShare();
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (installEvent) {
      const event = installEvent;
      setInstallEvent(null);
      await event.prompt();
      const choice = await event.userChoice;
      if (choice.outcome === 'accepted') {
        setVisible(false);
        // appinstalled opens the community-share prompt after the OS confirms installation.
      } else {
        setShowInstructions(true);
      }
      return;
    }
    setShowInstructions(true);
  };

  const share = async () => {
    const shareData = {
      title: 'Work Social',
      text: 'Join Work Social — your social work space for teams, work and business.',
      url: window.location.origin,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        markSharePromptSeen();
        setShareVisible(false);
        return;
      }
      await navigator.clipboard.writeText(shareData.url);
      setShareFeedback('Work Social link copied. Share it with your friends!');
      markSharePromptSeen();
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      try {
        await navigator.clipboard.writeText(shareData.url);
        setShareFeedback('Work Social link copied. Share it with your friends!');
        markSharePromptSeen();
      } catch {
        setShareFeedback('Please copy the Work Social address from your browser and share it with friends.');
      }
    }
  };

  if (shareVisible) {
    return (
      <div className="ws-install-backdrop" role="presentation">
        <section className="ws-install-card ws-community-card" role="dialog" aria-modal="true" aria-labelledby="ws-community-title">
          <button className="ws-install-close" type="button" aria-label="Close share prompt" onClick={() => { snoozeSharePrompt(); setShareVisible(false); }}>×</button>
          <div className="ws-community-icon" aria-hidden="true">♥</div>
          <p className="ws-install-eyebrow">GROW THE WORK SOCIAL COMMUNITY</p>
          <h2 id="ws-community-title">Bring your friends along</h2>
          <p className="ws-install-copy">Work is better together. Invite friends, workers and teams to join the Work Social community.</p>
          <button className="ws-install-primary ws-share-primary" type="button" onClick={() => void share()}>↗ Share Work Social</button>
          <button className="ws-install-later" type="button" onClick={() => { markSharePromptSeen(); setShareVisible(false); }}>Maybe Later</button>
          {shareFeedback && <p className="ws-share-feedback" role="status">{shareFeedback}</p>}
        </section>
      </div>
    );
  }

  if (!visible) return null;
  return (
    <div className="ws-install-backdrop" role="presentation">
      <section className="ws-install-card" role="dialog" aria-modal="true" aria-labelledby="ws-install-title">
        <button className="ws-install-close" type="button" aria-label="Close install prompt" onClick={() => setVisible(false)}>×</button>
        <div className="ws-install-icon" aria-hidden="true">WS</div>
        <p className="ws-install-eyebrow">YOUR WORKSPACE, ONE TAP AWAY</p>
        <h2 id="ws-install-title">Install Work Social</h2>
        <p className="ws-install-copy">Add Work Social to your phone for quick access, just like an app.</p>
        {showInstructions && (
          <div className="ws-install-instructions">
            {ios ? (
              <>
                <strong>Install on iPhone</strong>
                <p>1. Tap the Share icon in Safari.</p>
                <p>2. Choose “Add to Home Screen”.</p>
                <p>3. Tap “Add” to finish.</p>
              </>
            ) : (
              <>
                <strong>Install from your browser</strong>
                <p>Open your browser menu (⋮) and choose “Install app” or “Add to Home screen”.</p>
              </>
            )}
          </div>
        )}
        <button className="ws-install-primary" type="button" onClick={() => void install()}>
          {showInstructions ? 'Got it' : installEvent ? 'Install Work Social' : 'How to install'}
        </button>
        <button className="ws-install-later" type="button" onClick={() => setVisible(false)}>Maybe Later</button>
      </section>
    </div>
  );
}
