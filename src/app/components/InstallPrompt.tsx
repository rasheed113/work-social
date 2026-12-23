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
    // The prompt still closes for this visit when storage is unavailable.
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
    const completeShare = (message = '') => {
      markSharePromptSeen();
      setShareFeedback(message);
      setShareVisible(false);
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        completeShare();
        return;
      }
      await navigator.clipboard.writeText(shareData.url);
      completeShare('Work Social link copied. Share it with your friends!');
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      try {
        await navigator.clipboard.writeText(shareData.url);
        completeShare('Work Social link copied. Share it with your friends!');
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
          <div className="ws-prompt-art ws-community-art" aria-hidden="true">
            <span className="ws-prompt-orbit ws-prompt-orbit-one" />
            <span className="ws-prompt-orbit ws-prompt-orbit-two" />
            <span className="ws-prompt-symbol">♥</span>
            <span className="ws-prompt-spark ws-prompt-spark-one">✦</span>
            <span className="ws-prompt-spark ws-prompt-spark-two">✧</span>
          </div>
          <p className="ws-install-eyebrow ws-community-eyebrow">GROW TOGETHER · WORK SOCIAL</p>
          <h2 id="ws-community-title">Good things are better shared.</h2>
          <p className="ws-install-copy">Invite your friends, workers and teams to discover a smarter space to connect and work together.</p>
          <div className="ws-community-pills" aria-label="Who you can invite">
            <span>Friends</span><span>Workers</span><span>Teams</span>
          </div>
          <button className="ws-install-primary ws-share-primary" type="button" onClick={() => void share()}>
            <span aria-hidden="true">↗</span> Share Work Social
          </button>
          <button className="ws-install-later" type="button" onClick={() => { snoozeSharePrompt(); setShareVisible(false); }}>Maybe Later</button>
          {shareFeedback && <p className="ws-share-feedback" role="status">{shareFeedback}</p>}
        </section>
      </div>
    );
  }

  if (!visible) return null;
  return (
    <div className="ws-install-backdrop" role="presentation">
      <section className="ws-install-card ws-install-premium-card" role="dialog" aria-modal="true" aria-labelledby="ws-install-title">
        <button className="ws-install-close" type="button" aria-label="Close install prompt" onClick={() => setVisible(false)}>×</button>
        <div className="ws-prompt-art ws-install-art" aria-hidden="true">
          <span className="ws-prompt-orbit ws-prompt-orbit-one" />
          <span className="ws-prompt-orbit ws-prompt-orbit-two" />
          <span className="ws-prompt-symbol ws-install-symbol">WS</span>
          <span className="ws-prompt-spark ws-prompt-spark-one">✦</span>
          <span className="ws-prompt-spark ws-prompt-spark-two">✧</span>
        </div>
        <p className="ws-install-eyebrow">YOUR WORKSPACE · ONE TAP AWAY</p>
        <h2 id="ws-install-title">Make Work Social yours.</h2>
        <p className="ws-install-copy">Install the app for a faster, app-like experience and keep your workspace just one tap away.</p>
        <div className="ws-install-benefits">
          <span><i aria-hidden="true">⚡</i> Quick access</span>
          <span><i aria-hidden="true">⌂</i> Home screen</span>
          <span><i aria-hidden="true">✦</i> App-like feel</span>
        </div>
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
        <button className="ws-install-primary ws-install-cta" type="button" onClick={() => void install()}>
          {showInstructions ? 'Got it' : installEvent ? 'Install Work Social' : 'Show me how to install'}
          {!showInstructions && <span aria-hidden="true"> →</span>}
        </button>
        <button className="ws-install-later" type="button" onClick={() => setVisible(false)}>Maybe Later</button>
      </section>
    </div>
  );
}
