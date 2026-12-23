import { GuideCallout } from '../GuideCallout';
import { GuideScreenshot } from '../GuideScreenshot';
import { GuideSpotlight } from '../GuideSpotlight';

export function SocialMediaSlide() {
  return (
    <section className="ws-guide-slide ws-guide-slide--social" aria-label="Social Media guide">
      <div className="ws-guide-slide-heading">
        <span className="ws-guide-module-tag">01 · SOCIAL MEDIA</span>
        <h2>Apni community se connected raho.</h2>
        <p>Social Home par shortcuts, stories, posts aur community activity ek hi jagah milti hai.</p>
      </div>
      <GuideScreenshot
        src="/guide/social/Screenshot_20261223-123023.webp"
        alt="Real Work Social Home showing Pages, stories, Create a post, Community feed and social navigation"
      >
        <GuideSpotlight top="8%" left="4%" width="92%" height="6%" label="06 · Invite, Chat & menu" />
        <GuideSpotlight top="29%" left="6%" width="53%" height="9%" label="01 · Pages" />
        <GuideSpotlight top="41%" left="3%" width="94%" height="8%" label="02 · Stories" />
        <GuideSpotlight top="50%" left="3%" width="94%" height="10%" label="03 · Create a post" />
        <GuideSpotlight top="64%" left="3%" width="94%" height="13%" label="04 · Community feed" />
        <GuideSpotlight top="92%" left="3%" width="94%" height="7%" label="05 · Social navigation" />
      </GuideScreenshot>
      <div className="ws-guide-callouts">
        <GuideCallout icon="01" title="Pages" tone="peach">Pages par tap karke communities aur public pages explore karo.</GuideCallout>
        <GuideCallout icon="02" title="Stories" tone="violet">Friends ki stories dekho aur plus button se apni story share karo.</GuideCallout>
        <GuideCallout icon="03" title="Create a post" tone="blue">Photos, updates aur moments ko apni community ke saath share karo.</GuideCallout>
        <GuideCallout icon="04" title="Community feed" tone="mint">Latest posts dekho aur available like, comment aur share actions use karo.</GuideCallout>
        <GuideCallout icon="05" title="Bottom navigation" tone="cyan">Home, Marketplace, Friends, Activity aur Profile ke darmiyan move karo.</GuideCallout>
        <GuideCallout icon="06" title="Header shortcuts" tone="violet">Invite se logon ko bulao, Chat kholo aur menu se workspace ya User Guide access karo.</GuideCallout>
      </div>
    </section>
  );
}
