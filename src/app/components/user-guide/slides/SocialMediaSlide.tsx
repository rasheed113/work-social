import { GuideCallout } from '../GuideCallout';
import { GuideScreenshot } from '../GuideScreenshot';
import { GuideSpotlight } from '../GuideSpotlight';

export function SocialMediaSlide() {
  return (
    <section className="ws-guide-slide ws-guide-slide--social" aria-label="Social Media guide">
      <div className="ws-guide-slide-heading">
        <span className="ws-guide-module-tag">01 · SOCIAL MEDIA</span>
        <h2>Apni community se connected raho.</h2>
        <p>Social Home par important shortcuts, stories, posts aur community activity ek hi jagah milti hai.</p>
      </div>

      <GuideScreenshot
        src="/guide/social/Screenshot_20261223-123023.webp"
        alt="Work Social Home screen showing Pages, stories, Create a post, Community feed and bottom navigation"
      >
        <GuideSpotlight top="7%" left="34%" width="32%" height="5%" label="06" />
        <GuideSpotlight top="29%" left="34%" width="32%" height="8%" label="01" />
        <GuideSpotlight top="41%" left="34%" width="32%" height="7%" label="02" />
        <GuideSpotlight top="49%" left="34%" width="32%" height="10%" label="03" />
        <GuideSpotlight top="62%" left="34%" width="32%" height="8%" label="04" />
        <GuideSpotlight top="90%" left="34%" width="32%" height="7%" label="05" />
      </GuideScreenshot>

      <div className="ws-guide-callouts">
        <GuideCallout icon="01" title="Pages shortcut" tone="peach">Pages par tap karke communities aur public pages explore karo.</GuideCallout>
        <GuideCallout icon="02" title="Stories" tone="violet">Friends ki stories dekho aur apni story share karne ke liye plus button use karo.</GuideCallout>
        <GuideCallout icon="03" title="Create a post" tone="blue">Photos, updates aur moments ko apni community ke saath share karo.</GuideCallout>
        <GuideCallout icon="04" title="Community feed" tone="mint">Latest posts dekho aur posts par available like, comment aur share actions use karo.</GuideCallout>
        <GuideCallout icon="05" title="Bottom navigation" tone="cyan">Home, Marketplace, Friends, Activity aur Profile ke darmiyan asani se move karo.</GuideCallout>
        <GuideCallout icon="✧" title="Quick access" tone="violet">Header se Invite, Chat aur three-line workspace menu open kar sakte ho.</GuideCallout>
      </div>
    </section>
  );
}
