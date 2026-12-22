import { goBack } from '../navigationHistory';

const sections = [
  {
    title: '1. About these Terms',
    paragraphs: [
      'These Terms & Conditions govern your access to and use of Work Social, including its social features, messaging, Pages, Marketplace, work records, team tools and related services.',
      'By accessing or using Work Social, you agree to these Terms. If you do not agree, do not use the service.',
    ],
  },
  {
    title: '2. Your account',
    paragraphs: [
      'You are responsible for providing accurate account information, keeping your sign-in credentials secure and all activity carried out through your account.',
      'You must not impersonate another person, share access in a way that compromises account security, or use another person’s account without permission. Keep your profile information up to date.',
    ],
  },
  {
    title: '3. Respectful and lawful use',
    paragraphs: [
      'Use Work Social lawfully and respectfully. Do not use the service to threaten, harass, exploit, defraud or harm others; distribute unlawful or harmful material; send spam; infringe intellectual-property or privacy rights; or interfere with the service or its security.',
      'Do not attempt to access another user’s account, private information, messages, teams or records without authorization. Do not misuse reporting, blocking, invitations or other community features.',
    ],
  },
  {
    title: '4. Your content and interactions',
    paragraphs: [
      'You remain responsible for the content you create, upload, share or send, including posts, comments, messages, Page information, Marketplace listings, images and files.',
      'Only share content you have the right to use. You give Work Social permission to host, store, process and display your content as needed to operate the features you choose and to deliver that content to the audiences and recipients you select.',
      'You are responsible for checking audience, privacy and sharing settings before publishing. Content shared with other people may be copied, saved or reshared by them.',
    ],
  },
  {
    title: '5. Work, team and financial records',
    paragraphs: [
      'Work Social provides tools to record and organize work activity, piece counts, rates, expenses, payments and team information. You are responsible for entering accurate information and reviewing records, calculations and totals before relying on them.',
      'These tools are record-keeping and organization features. Unless a feature expressly says otherwise, displaying a payment or balance record does not mean Work Social has transferred, collected or verified money. Resolve work and payment arrangements directly with the relevant people.',
    ],
  },
  {
    title: '6. Pages and Marketplace',
    paragraphs: [
      'Page owners and people who publish listings are responsible for the accuracy, legality and fulfillment of the information, offers, goods or services they publish.',
      'Work Social is a platform for connecting users. We do not guarantee the identity, quality, safety, availability or performance of another user, listing, product or service. Use appropriate care before entering an agreement or sharing personal information.',
    ],
  },
  {
    title: '7. Service availability and changes',
    paragraphs: [
      'We may update, improve, suspend or discontinue parts of Work Social to maintain, secure or improve the service. We aim to keep the service available but do not promise uninterrupted or error-free operation.',
      'Features may change over time. We may update these Terms when the service or applicable requirements change. The effective date shown on this page identifies the current published version.',
    ],
  },
  {
    title: '8. Restrictions and account action',
    paragraphs: [
      'We may restrict or suspend access where reasonably necessary to protect users, investigate suspected abuse, address security risks or respond to a violation of these Terms or applicable law.',
      'Where appropriate and practical, we will provide information about the restriction and any available way to request a review.',
    ],
  },
  {
    title: '9. Disclaimers and responsibility',
    paragraphs: [
      'To the extent permitted by applicable law, Work Social is provided on an “as available” basis. You are responsible for your decisions, your content, your interactions with other users and the accuracy of information you enter.',
      'Nothing in these Terms excludes rights or remedies that cannot legally be excluded. To the extent permitted by law, Work Social is not responsible for indirect or consequential loss arising from your use of the service.',
    ],
  },
  {
    title: '10. Contact and questions',
    paragraphs: [
      'If you have a question about these Terms or need help with your account, use the official Work Social support channel made available to you.',
    ],
  },
];

export function TermsAndConditionsPage() {
  return <main className="ws-terms-page">
    <style>{`
      .ws-terms-page{width:100%;max-width:900px;min-width:0;margin:0 auto;padding:4px 0 24px;box-sizing:border-box;color:#111827}
      .ws-terms-page__back{display:inline-flex;align-items:center;gap:8px;min-height:40px;margin:0 0 12px;padding:8px 13px;border:1px solid #dbeafe;border-radius:11px;background:#eff6ff;color:#1d4ed8;font:inherit;font-size:13px;font-weight:800;cursor:pointer}
      .ws-terms-page__hero{padding:20px 18px;border:1px solid #dbeafe;border-radius:18px;background:linear-gradient(135deg,#eff6ff 0%,#f5f3ff 56%,#fff 100%);box-shadow:0 8px 22px rgba(37,99,235,.07)}
      .ws-terms-page__eyebrow{margin:0 0 7px;color:#4f46e5;font-size:10px;font-weight:900;letter-spacing:.12em;text-transform:uppercase}
      .ws-terms-page h1{margin:0;color:#111827;font-size:clamp(24px,5vw,32px);line-height:1.15;font-weight:950;letter-spacing:-.035em}
      .ws-terms-page__date{margin:9px 0 0;color:#64748b;font-size:12px;font-weight:700}
      .ws-terms-page__intro{margin:16px 2px 14px;color:#475569;font-size:13px;line-height:1.7}
      .ws-terms-page__sections{display:grid;gap:10px}
      .ws-terms-page__section{padding:15px 16px;border:1px solid #e8edf4;border-radius:14px;background:#fff;box-shadow:0 5px 15px rgba(15,23,42,.035)}
      .ws-terms-page__section h2{margin:0 0 8px;color:#1e3a8a;font-size:14px;line-height:1.35;font-weight:900}
      .ws-terms-page__section p{margin:0;color:#475569;font-size:13px;line-height:1.7}
      .ws-terms-page__section p+p{margin-top:8px}
      .ws-terms-page__footer{margin:14px 2px 0;color:#94a3b8;font-size:11px;line-height:1.6;text-align:center}
      .ws-terms-page button:focus-visible{outline:2px solid #2563eb;outline-offset:3px}
      @media(min-width:700px){.ws-terms-page__sections{grid-template-columns:repeat(2,minmax(0,1fr))}.ws-terms-page__hero{padding:25px 24px}}
      @media(max-width:380px){.ws-terms-page__section{padding:13px}.ws-terms-page__section p{font-size:12.5px}}
      @media(prefers-reduced-motion:reduce){.ws-terms-page *{scroll-behavior:auto!important;transition:none!important}}
    `}</style>
    <button type="button" className="ws-terms-page__back" onClick={() => goBack('/profile')}><span aria-hidden="true">←</span> Back to Profile</button>
    <header className="ws-terms-page__hero">
      <p className="ws-terms-page__eyebrow">Work Social · Legal</p>
      <h1>Terms &amp; Conditions</h1>
      <p className="ws-terms-page__date">Effective date: 22 December 2026</p>
    </header>
    <p className="ws-terms-page__intro">Please read these terms carefully. They explain the basic rules for using Work Social and its social, communication, Marketplace and work-management features.</p>
    <div className="ws-terms-page__sections">
      {sections.map(section => <section className="ws-terms-page__section" key={section.title}>
        <h2>{section.title}</h2>
        {section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      </section>)}
    </div>
    <p className="ws-terms-page__footer">Work Social · Terms &amp; Conditions</p>
  </main>;
}
