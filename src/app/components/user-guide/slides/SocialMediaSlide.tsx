import { GuideCallout } from '../GuideCallout';
import { GuideScreenshot } from '../GuideScreenshot';
import { GuideSpotlight } from '../GuideSpotlight';

export function SocialMediaSlide() {
  return (
    <section className="ws-guide-slide ws-guide-slide--social" aria-label="Social Media guide">
      <div className="ws-guide-slide-heading">
        <span className="ws-guide-module-tag">01 · SOCIAL MEDIA</span>
        <h2>Apni community se connected raho.</h2>
        <p>Share updates, discover people aur apni community ke saath engage karo.</p>
      </div>
      <GuideScreenshot src="/guide/social/social-home.webp" alt="Work Social Home and community feed">
        <GuideSpotlight top="8%" left="5%" width="90%" height="19%" label="Your community" />
      </GuideScreenshot>
      <div className="ws-guide-callouts">
        <GuideCallout icon="✦" title="Posts & updates" tone="violet">Photos aur updates share karo, aur doosron ki posts par like aur comment karo.</GuideCallout>
        <GuideCallout icon="◎" title="People & Pages" tone="blue">Friends discover karo aur Pages ke zariye communities explore karo.</GuideCallout>
      </div>
    </section>
  );
}
