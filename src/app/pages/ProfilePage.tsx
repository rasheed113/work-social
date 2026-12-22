import { ProfilePanel } from '../../features/profile/components/ProfilePanel';
import { signOut } from '../../features/auth/api/signOut';
import { navigate } from '../navigationHistory';

interface ProfilePageProps { profileId: string; viewerId?: string; }

export function ProfilePage({ profileId, viewerId }: ProfilePageProps) {
  const isOwner = !viewerId || viewerId === profileId;
  return <main className="premium-profile-page">
    <style>{`
      .premium-profile-page {
        min-width: 0;
        color: #17202a;
      }
      .premium-profile-page > h1 {
        margin: 0 0 16px;
        font-size: clamp(28px, 5vw, 40px);
        line-height: 1.05;
        font-weight: 950;
        letter-spacing: -.04em;
        color: transparent;
        background: linear-gradient(135deg, #2563eb 0%, #2563eb 38%, #0ea5e9 72%, #60a5fa 100%);
        -webkit-background-clip: text;
        background-clip: text;
        -webkit-text-fill-color: transparent;
        filter: drop-shadow(0 7px 16px rgba(37,99,235,.14));
      }
      .premium-profile-page .foundation-card {
        position: relative;
        min-width: 0;
        box-sizing: border-box;
        overflow: hidden;
        border: 1px solid rgba(37,99,235,.15);
        border-radius: 22px;
        background: linear-gradient(145deg, rgba(255,255,255,.985), rgba(241,245,255,.94) 58%, rgba(248,250,252,.96));
        box-shadow: 0 14px 34px rgba(15,23,42,.075), 0 2px 7px rgba(37,99,235,.045), inset 0 1px 0 rgba(255,255,255,.98);
      }
      .premium-profile-page > section > section.foundation-card[style*="text-align:center"] {
        padding: 26px 20px 22px;
        isolation: isolate;
      }
      .premium-profile-page > section > section.foundation-card[style*="text-align:center"]::before {
        content: '';
        position: absolute;
        z-index: -1;
        width: 270px;
        height: 190px;
        top: -105px;
        left: 50%;
        transform: translateX(-50%);
        border-radius: 50%;
        background: radial-gradient(circle, rgba(37,99,235,.18) 0%, rgba(14,165,233,.08) 42%, rgba(96,165,250,0) 72%);
        pointer-events: none;
      }
      .premium-profile-page > section > section.foundation-card[style*="text-align:center"]::after {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: inherit;
        background: linear-gradient(180deg, rgba(255,255,255,.26), transparent 35%);
        pointer-events: none;
      }
      .premium-profile-page > section > section.foundation-card[style*="text-align:center"] > img {
        position: relative;
        z-index: 1;
        border: 4px solid rgba(255,255,255,.98);
        outline: 1px solid rgba(37,99,235,.16);
        box-shadow: 0 11px 28px rgba(37,99,235,.22), 0 0 0 7px rgba(37,99,235,.055);
      }
      .premium-profile-page > section > section.foundation-card[style*="text-align:center"] > h2 {
        position: relative;
        z-index: 1;
        margin: 16px 0 5px;
        font-size: clamp(23px, 5vw, 31px);
        line-height: 1.1;
        font-weight: 950;
        letter-spacing: -.03em;
        color: #111827;
        text-shadow: 0 2px 8px rgba(15,23,42,.09);
      }
      .premium-profile-page > section > section.foundation-card[style*="text-align:center"] > p {
        position: relative;
        z-index: 1;
        margin: 5px auto;
        max-width: 680px;
        color: #475569;
        line-height: 1.55;
      }
      .premium-profile-page > section > section.foundation-card[style*="text-align:center"] > p:first-of-type {
        color: #64748b;
        font-size: 13px;
        font-weight: 750;
      }
      .premium-profile-page > section > section.foundation-card[style*="text-align:center"] > div[style*="display:flex"] {
        position: relative;
        z-index: 2;
        margin-top: 17px;
      }
      .premium-profile-page button {
        min-height: 38px;
        border: 1px solid rgba(37,99,235,.12);
        border-radius: 999px;
        padding: 8px 14px;
        background: rgba(255,255,255,.86);
        color: #334155;
        font: inherit;
        font-size: 13px;
        font-weight: 850;
        box-shadow: 0 6px 16px rgba(15,23,42,.065), inset 0 1px 0 rgba(255,255,255,.96);
        transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease, background .18s ease;
      }
      .premium-profile-page button:hover:not(:disabled) {
        transform: translateY(-1px);
        border-color: rgba(37,99,235,.28);
        box-shadow: 0 9px 20px rgba(37,99,235,.11), inset 0 1px 0 rgba(255,255,255,.98);
      }
      .premium-profile-page button:active:not(:disabled) { transform: translateY(0); }
      .premium-profile-page button:disabled { opacity: .58; cursor: default; }
      .premium-profile-page > section > section.foundation-card[style*="text-align:center"] > div[style*="display:flex"] button:first-child {
        background: linear-gradient(135deg, #2563eb, #0ea5e9);
        border-color: transparent;
        color: #fff;
        box-shadow: 0 8px 19px rgba(37,99,235,.20), inset 0 1px 0 rgba(255,255,255,.24);
      }
      .premium-profile-page > section > section.foundation-card[style*="text-align:center"] > div[style*="display:flex"] button:first-child:hover:not(:disabled) {
        box-shadow: 0 11px 24px rgba(37,99,235,.25), inset 0 1px 0 rgba(255,255,255,.28);
      }
      .premium-profile-page > section > section:not(.foundation-card) {
        min-width: 0;
      }
      .premium-profile-page > section > footer.foundation-card {
        margin-top: 18px !important;
        padding: 13px 16px;
        border-radius: 17px;
        text-align: center;
        color: #64748b;
        font-size: 13px;
        box-shadow: 0 8px 22px rgba(15,23,42,.055), inset 0 1px 0 rgba(255,255,255,.96);
      }
      .premium-profile-page > section > footer.foundation-card p { margin: 0; }
      .premium-profile-page > section.foundation-card[aria-label="Account"] {
        margin-top: 18px;\n        margin-bottom: 18px;
        padding: 14px 16px;
        display: flex;
        flex-direction: column;
        align-items: stretch;
        justify-content: flex-start;
        gap: 10px;
        background: linear-gradient(145deg, rgba(255,255,255,.98), rgba(250,245,255,.95));
      }
      .premium-profile-page > section.foundation-card[aria-label="Account"] h2 {
        margin: 0;
        font-size: 16px;
        font-weight: 900;
        letter-spacing: -.015em;
      }
      .premium-profile-page > section.foundation-card[aria-label="Account"] h2::before {
        content: '⚙';
        display: inline-grid;
        place-items: center;
        width: 31px;
        height: 31px;
        margin-right: 9px;
        vertical-align: middle;
        border-radius: 10px;
        background: linear-gradient(135deg, rgba(37,99,235,.14), rgba(34,193,220,.12));
        box-shadow: inset 0 1px 0 rgba(255,255,255,.9);
        font-size: 14px;
      }
      .premium-profile-page .account-action-row {\n        display: grid;\n        grid-template-columns: repeat(2, minmax(0, 1fr));\n        gap: 8px;\n      }\n      .premium-profile-page .account-action-row button { width: 100%; min-width: 0; }\n      .premium-profile-page .account-switch-button {\n        border-color: rgba(37,99,235,.20);\n        background: linear-gradient(135deg, #eff6ff, #e0f2fe);\n        color: #1d4ed8;\n      }\n      .premium-profile-page .account-switch-button:hover:not(:disabled) {\n        border-color: rgba(37,99,235,.36);\n        box-shadow: 0 8px 18px rgba(37,99,235,.11);\n      }\n      .premium-profile-page .account-action-row {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      .premium-profile-page .account-action-row button { width: 100%; min-width: 0; }
      .premium-profile-page .account-switch-button {
        border-color: rgba(37,99,235,.20);
        background: linear-gradient(135deg, #eff6ff, #e0f2fe);
        color: #1d4ed8;
      }
      .premium-profile-page .account-switch-button:hover:not(:disabled) {
        border-color: rgba(37,99,235,.36);
        box-shadow: 0 8px 18px rgba(37,99,235,.11);
      }
      .premium-profile-page .account-signout-button {
        width: 100%;
        min-height: 42px;
        flex-shrink: 0;
        border-color: rgba(220,38,38,.15);
        background: linear-gradient(135deg, rgba(254,242,242,.98), rgba(255,247,247,.96));
        color: #b4232d;
      }
      .premium-profile-page .account-signout-button:hover:not(:disabled) {
        border-color: rgba(220,38,38,.28);
        box-shadow: 0 8px 18px rgba(127,29,29,.10);
      }
      .premium-profile-page .account-terms-button {
        width: 100%;
        min-height: 46px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 9px 13px;
        border: 1px solid rgba(99,102,241,.16);
        border-radius: 12px;
        background: linear-gradient(110deg, #f5f3ff, #eff6ff 70%, #f0fdfa);
        color: #3730a3;
        text-align: left;
      }
      .premium-profile-page .account-terms-button:hover:not(:disabled) {
        border-color: rgba(79,70,229,.3);
        box-shadow: 0 8px 18px rgba(79,70,229,.09);
      }
      .premium-profile-page .account-terms-button__label {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }
      .premium-profile-page .account-terms-button__icon {
        width: 29px;
        height: 29px;
        display: inline-grid;
        place-items: center;
        flex: 0 0 29px;
        border-radius: 9px;
        background: rgba(255,255,255,.82);
        color: #4f46e5;
        font-size: 15px;
      }
      .premium-profile-page .account-terms-button__chevron {
        color: #6366f1;
        font-size: 22px;
        line-height: 1;
      }
      @media (max-width: 767px) {\n        .premium-profile-page { padding-bottom: calc(104px + env(safe-area-inset-bottom, 0px)); }\n        .premium-profile-page > h1 { margin-bottom: 13px; }
        .premium-profile-page > section > section.foundation-card[style*="text-align:center"] { padding: 22px 14px 19px; border-radius: 19px; }
        .premium-profile-page > section > section.foundation-card[style*="text-align:center"] > h2 { font-size: 23px; }
        .premium-profile-page button { min-height: 36px; padding: 7px 11px; font-size: 12.5px; }
        .premium-profile-page > section.foundation-card[aria-label="Account"] { padding: 12px 13px; margin-bottom: calc(104px + env(safe-area-inset-bottom, 0px)); }
      }
    `}</style>
    <h1>{isOwner ? 'Profile' : 'Public Profile'}</h1>
    <ProfilePanel profileId={profileId} viewerId={viewerId} />
    {isOwner && <section className="foundation-card" aria-label="Account">
      <h2>Account</h2>
      <div className="account-action-row">
        <button type="button" className="account-signout-button" onClick={() => void signOut()}>↪ Sign out</button>
        <button type="button" className="account-switch-button" onClick={() => void signOut()}>⇄ Switch account</button>
      </div>
      <button type="button" className="account-terms-button" onClick={() => navigate('/terms-and-conditions')}>
        <span className="account-terms-button__label"><span className="account-terms-button__icon" aria-hidden="true">▤</span>Terms &amp; Conditions</span>
        <span className="account-terms-button__chevron" aria-hidden="true">›</span>
      </button>
    </section>}
  </main>;
}
