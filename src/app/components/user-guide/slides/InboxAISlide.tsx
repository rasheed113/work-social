import { GuideCallout } from '../GuideCallout';
import { GuideScreenshot } from '../GuideScreenshot';
import { GuideSpotlight } from '../GuideSpotlight';

export function InboxAISlide() {
  return (
    <section className="ws-guide-slide ws-guide-slide--inbox-ai" aria-label="Inbox and AI guide">
      <div className="ws-guide-slide-heading">
        <span className="ws-guide-module-tag">04 · INBOX & AI</span>
        <h2>Conversations aur smart help — ek jagah.</h2>
        <p>Friends aur teams se chat karo; zaroorat par Work Social AI assistant se help lo.</p>
      </div>
      <GuideScreenshot src="/guide/inbox-ai/Screenshot_20261223-155803 (1).webp" alt="Inbox with Create group, people search, chats and Chats, Updates, Calls and AI Chat navigation">
        <GuideSpotlight top="9%" left="5%" width="90%" height="20%" label="Inbox & assistant" />
      </GuideScreenshot>
      <div className="ws-guide-callouts">
        <GuideCallout icon="💬" title="Inbox & groups" tone="cyan">Direct aur group conversations mein messages aur media share karo.</GuideCallout>
        <GuideCallout icon="✧" title="AI assistant" tone="violet">Work Social AI se apne kaam ke mutaliq guidance aur assistance lo.</GuideCallout>
      </div>
    </section>
  );
}
