import { GuideCallout } from '../GuideCallout';
import { GuideScreenshot } from '../GuideScreenshot';
import { GuideSpotlight } from '../GuideSpotlight';

interface SlideProps { language: 'ur' | 'en'; }

export function ExpenseManagerSlide({ language }: SlideProps) {
  const ur = language === 'ur';
  return (
    <section className="ws-guide-slide ws-guide-slide--expense" aria-label={ur ? 'اخراجات کا رہنما' : 'Expense Manager guide'}>
      <div className="ws-guide-slide-heading">
        <span className="ws-guide-module-tag">{ur ? '۰۳ · اخراجات کا مینیجر' : '03 · EXPENSE MANAGER'}</span>
        <h2>{ur ? 'اپنے اخراجات پر نظر رکھیں۔' : 'Keep track of your expenses.'}</h2>
        <p>{ur ? 'اپنے مالی ریکارڈ، لین دین اور اکاؤنٹس کو ایک جگہ منظم کریں۔' : 'Organize your financial records, transactions and accounts in one place.'}</p>
      </div>
      <GuideScreenshot
        src="/guide/expense/Screenshot_20261223-155926.webp"
        language={language}
        alt={ur ? 'مالی جائزہ اور سرگرمی' : 'Financial overview and activity'}
        shots={[
          { src: '/guide/expense/Screenshot_20261223-155926.webp', alt: ur ? 'مالی جائزہ' : 'Financial overview', label: ur ? 'جائزہ' : 'Overview' },
          { src: '/guide/expense/Screenshot_20261223-155929.webp', alt: ur ? 'لین دین کی فہرست' : 'Transactions list', label: ur ? 'لین دین' : 'Transactions' },
          { src: '/guide/expense/Screenshot_20261223-155938.webp', alt: ur ? 'اکاؤنٹس اور بیلنس' : 'Accounts and balances', label: ur ? 'اکاؤنٹس' : 'Accounts' },
          { src: '/guide/expense/Screenshot_20261223-155951.webp', alt: ur ? 'اخراجات کے مینیجر کا مزید اختیارات مینو' : 'Expense Manager more menu', label: ur ? 'مزید اختیارات' : 'More options' },
        ]}
      >
        <GuideSpotlight top="7%" left="4%" width="92%" height="18%" label={ur ? 'مالی جائزہ' : 'Financial overview'} />
        <GuideSpotlight top="27%" left="4%" width="92%" height="18%" label={ur ? 'کل بیلنس' : 'Total balance'} />
        <GuideSpotlight top="48%" left="4%" width="92%" height="36%" label={ur ? 'مالی سرگرمی' : 'Financial activity'} />
      </GuideScreenshot>
      <div className="ws-guide-callouts">
        <GuideCallout icon="01" title={ur ? 'مالی جائزہ' : 'Financial overview'} tone="blue">{ur ? 'اپنا بیلنس اور منتخب مدت کی مالی سرگرمی دیکھیں۔' : 'Review your balance and financial activity by period.'}</GuideCallout>
        <GuideCallout icon="02" title={ur ? 'لین دین' : 'Transactions'} tone="mint">{ur ? 'اپنے اخراجات اور آمدنی کی انٹریز تلاش اور فلٹر کریں۔' : 'Search and filter your expense and income entries.'}</GuideCallout>
        <GuideCallout icon="03" title={ur ? 'اکاؤنٹس' : 'Accounts'} tone="peach">{ur ? 'بینک اور کیش اکاؤنٹس کے بیلنس دیکھیں۔' : 'Review balances across bank and cash accounts.'}</GuideCallout>
        <GuideCallout icon="04" title={ur ? 'مزید اختیارات' : 'More options'} tone="violet">{ur ? 'کیٹیگریز، بجٹس، رپورٹس اور سیٹنگز تک رسائی حاصل کریں۔' : 'Access Categories, Budgets, Reports and Settings.'}</GuideCallout>
      </div>
    </section>
  );
}
