import { useEffect, useState } from 'react';

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

const DISMISSED_UNTIL_KEY = 'work-social-install-dismissed-until';
const DISMISS_DAYS = 7;
const INSTALL_REQUEST_EVENT = 'work-social:request-install';

function isIosDevice() {
  return /iPhone|iPad|iPod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function isMobileDevice() {
  return isIosDevice() || /Android/i.test(navigator.userAgent)
    || window.matchMedia('(max-width: 767px)').matches;
}

function isRunningInstalled() {
  return window.matchMedia('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function InstallPrompt() {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const ios = isIosDevice();

  useEffect(() => {
    if (!isMobileDevice() || isRunningInstalled()) return;

    let dismissed = false;
    try {
      dismissed = Number(localStorage.getItem(DISMISSED_UNTIL_KEY) || 0) > Date.now();
    } catch {
      // Storage can be unavailable in private browsing.
    }

    const onRequestInstall = () => {
      setShowInstructions(false);
      setVisible(true);
    };
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
      if (!dismissed) setVisible(true);
    };
    const onInstalled = () => {
      setVisible(false);
      setInstallEvent(null);
    };

    window.addEventListener(INSTALL_REQUEST_EVENT, onRequestInstall);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);

    const timer = dismissed ? undefined : window.setTimeout(() => setVisible(true), 1800);
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      window.removeEventListener(INSTALL_REQUEST_EVENT, onRequestInstall);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISSED_UNTIL_KEY, String(Date.now() + DISMISS_DAYS * 24 * 60 * 60 * 1000));
    } catch {
      // Dismiss for this mounted session if storage is unavailable.
    }
  };

  const install = async () => {
    if (installEvent) {
      await installEvent.prompt();
      const choice = await installEvent.userChoice;
      if (choice.outcome === 'accepted') {
        setVisible(false);
        setInstallEvent(null);
      }
      return;
    }
    setShowInstructions(true);
  };

  if (!visible) return null;
  return (
    <div className="ws-install-backdrop" role="presentation">
      <section className="ws-install-card" role="dialog" aria-modal="true" aria-labelledby="ws-install-title">
        <button className="ws-install-close" type="button" aria-label="Close install prompt" onClick={dismiss}>×</button>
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
          {showInstructions ? 'Got it' : installEvent ? 'Install app' : 'How to install'}
        </button>
        <button className="ws-install-later" type="button" onClick={dismiss}>Maybe later</button>
      </section>
    </div>
  );
}
