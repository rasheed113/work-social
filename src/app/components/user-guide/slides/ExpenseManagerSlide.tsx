import { GuideCallout } from '../GuideCallout';
import { GuideScreenshot } from '../GuideScreenshot';
import { GuideSpotlight } from '../GuideSpotlight';

export function ExpenseManagerSlide() {
  return (
    <section className="ws-guide-slide ws-guide-slide--expense" aria-label="Expense Manager guide">
      <div className="ws-guide-slide-heading">
        <span className="ws-guide-module-tag">03 · EXPENSE MANAGER</span>
        <h2>Expenses par nazar rakho.</h2>
        <p>Apne expenses ko record karo aur apni spending ko samajhne ke liye history review karo.</p>
      </div>
      <GuideScreenshot src="/guide/expense/Screenshot_20261223-155926.webp" alt="Financial Overview with balance and financial activity periods">
        <GuideSpotlight top="7%" left="4%" width="92%" height="22%" label="Expense overview" />
      </GuideScreenshot>
      <div className="ws-guide-callouts">
        <GuideCallout icon="＋" title="Record expenses" tone="mint">Naye expenses add karo aur unki details organized rakho.</GuideCallout>
        <GuideCallout icon="▤" title="Review history" tone="peach">Transactions aur available reports ko review karo.</GuideCallout>
      </div>
    </section>
  );
}
