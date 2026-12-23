import { GuideCallout } from '../GuideCallout';
import { GuideScreenshot } from '../GuideScreenshot';
import { GuideSpotlight } from '../GuideSpotlight';

export function PersonalDiarySlide() {
  return (
    <section className="ws-guide-slide ws-guide-slide--diary" aria-label="Personal Diary guide">
      <div className="ws-guide-slide-heading">
        <span className="ws-guide-module-tag">05 · PERSONAL DIARY</span>
        <h2>Apne personal notes apne paas rakho.</h2>
        <p>Personal Diary mein apne thoughts aur important notes ko organize karo.</p>
      </div>
      <GuideScreenshot src="/guide/diary/Screenshot_20261223-162428.webp" alt="Personal Diary showing Private mode, search, Timeline, Calendar, Add and reminders">
        <GuideSpotlight top="8%" left="4%" width="92%" height="22%" label="Your diary" />
      </GuideScreenshot>
      <div className="ws-guide-callouts">
        <GuideCallout icon="📔" title="Personal entries" tone="peach">Apne notes aur daily thoughts ko diary entries ki surat mein save karo.</GuideCallout>
        <GuideCallout icon="⌁" title="Your own space" tone="violet">Diary ko apni personal reflection aur notes ke liye use karo.</GuideCallout>
      </div>
    </section>
  );
}
