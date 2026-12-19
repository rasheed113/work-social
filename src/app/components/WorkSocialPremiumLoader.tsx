import type { CSSProperties } from 'react';
import './work-social-premium-loader.css';

interface WorkSocialPremiumLoaderProps { title?: string; message?: string; status?: string; }

function canOfferInstall() {
  if (typeof window === 'undefined') return false;
  const installed = window.matchMedia('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return mobile && !installed;
}

export function WorkSocialPremiumLoader({
  title = 'Opening Work Social',
  message = 'Preparing your workspace…',
  status = 'Securing your workspace',
}: WorkSocialPremiumLoaderProps) {
  const showInstallButton = canOfferInstall();

  return (
    <main className="ws-page-loader" role="main" aria-busy="true">
      <div className="ws-loader-ambient ws-loader-ambient-one" aria-hidden="true" />
      <div className="ws-loader-ambient ws-loader-ambient-two" aria-hidden="true" />
      <section className="ws-page-loader-card" aria-label={`${title}. ${message}`}>
        <div className="ws-page-loader-mark-wrap" aria-hidden="true">
          <div className="ws-page-loader-orbit ws-page-loader-orbit-a" />
          <div className="ws-page-loader-orbit ws-page-loader-orbit-b" />
          <div className="ws-page-loader-orbit ws-page-loader-orbit-c" />
          <div className="ws-page-loader-core-glow" />
          <div className="ws-page-loader-mark"><img src="/icons/work-social.png" alt="" width="76" height="76" decoding="async" fetchPriority="high" /></div>
        </div>
        <div className="ws-page-loader-eyebrow">YOUR SOCIAL WORK SPACE</div>
        <h1 className="ws-page-loader-title">Work Social</h1>
        <p className="ws-page-loader-copy">{message}</p>
        {showInstallButton && (
          <button
            className="ws-page-loader-install"
            type="button"
            onClick={() => window.dispatchEvent(new Event('work-social:request-install'))}
          >
            <span aria-hidden="true">↓</span>
            Install Work Social
          </button>
        )}
        <div className="ws-page-loader-progress" aria-hidden="true"><span /></div>
        <div className="ws-page-loader-status" role="status" aria-live="polite"><i /><span>{status}</span></div>
      </section>
    </main>
  );
}

export const premiumLoaderStyle: CSSProperties = { minHeight: '100dvh' };
