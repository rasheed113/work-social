import { GuideCallout } from '../GuideCallout';
import { GuideScreenshot } from '../GuideScreenshot';
import { GuideSpotlight } from '../GuideSpotlight';

export function WorkSlide() {
  return (
    <section className="ws-guide-slide ws-guide-slide--work" aria-label="Work guide">
      <div className="ws-guide-slide-heading">
        <span className="ws-guide-module-tag">02 · WORK</span>
        <h2>Kaam aur earning ka clear record.</h2>
        <p>Apna work manage karo, progress dekho aur teams ke saath organized raho.</p>
      </div>
      <GuideScreenshot src="/guide/work/Screenshot_20261223-155832.webp" alt="Personal Work dashboard showing Personal Work, My Teams, Settings and Work House navigation">
        <GuideSpotlight top="12%" left="4%" width="92%" height="24%" label="Work overview" />
      </GuideScreenshot>
      <div className="ws-guide-callouts">
        <GuideCallout icon="🧰" title="Work tracking" tone="blue">Daily work entries aur piece-based payable records ko manage karo.</GuideCallout>
        <GuideCallout icon="👥" title="Teams & payments" tone="mint">Contractor workflows aur team payment history ko ek jagah dekho.</GuideCallout>
      </div>
    </section>
  );
}
