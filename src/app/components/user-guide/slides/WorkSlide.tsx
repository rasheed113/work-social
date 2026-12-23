import { GuideCallout } from '../GuideCallout';
import { GuideScreenshot } from '../GuideScreenshot';
import { GuideSpotlight } from '../GuideSpotlight';

interface SlideProps { language: 'ur' | 'en'; }

export function WorkSlide({ language }: SlideProps) {
  const ur = language === 'ur';
  return (
    <section className="ws-guide-slide ws-guide-slide--work" aria-label={ur ? 'کام کا رہنما' : 'Work guide'}>
      <div className="ws-guide-slide-heading">
        <span className="ws-guide-module-tag">{ur ? '۰۲ · کام' : '02 · WORK'}</span>
        <h2>{ur ? 'کام اور آمدنی کا واضح ریکارڈ۔' : 'A clear record of work and earnings.'}</h2>
        <p>{ur ? 'اپنا کام منظم کریں، پیش رفت دیکھیں اور ٹیموں کا انتظام کریں۔' : 'Manage your work, track progress and stay organized across teams.'}</p>
      </div>
      <GuideScreenshot
        src="/guide/work/Screenshot_20261223-155832.webp"
        language={language}
        alt={ur ? 'پرسنل ورک ڈیش بورڈ' : 'Personal Work dashboard'}
        shots={[
          { src: '/guide/work/Screenshot_20261223-155832.webp', alt: ur ? 'پرسنل ورک ڈیش بورڈ' : 'Personal Work dashboard', label: ur ? 'پرسنل ورک' : 'Personal Work' },
          { src: '/guide/work/Screenshot_20261223-155839.webp', alt: ur ? 'ورک ہاؤس ڈیش بورڈ' : 'Work House dashboard', label: ur ? 'ورک ہاؤس' : 'Work House' },
          { src: '/guide/work/Screenshot_20261223-155842.jpg', alt: ur ? 'فنانس کمانڈ سینٹر' : 'Finance Command Center', label: ur ? 'فنانس' : 'Finance' },
          { src: '/guide/work/Screenshot_20261223-155852.webp', alt: ur ? 'ورک موڈ کا انتخاب' : 'Work mode selector', label: ur ? 'ورک موڈ' : 'Work mode' },
          { src: '/guide/work/Screenshot_20261223-155918.webp', alt: ur ? 'ورک اسپیس نیویگیشن مینو' : 'Workspace navigation menu', label: ur ? 'ورک اسپیس مینو' : 'Workspace menu' },
        ]}
      >
        <GuideSpotlight top="10%" left="4%" width="92%" height="27%" label={ur ? 'پرسنل ورک کا جائزہ' : 'Personal Work overview'} />
        <GuideSpotlight top="43%" left="4%" width="92%" height="34%" label={ur ? 'لائیو ورک فیلڈ' : 'Live work field'} />
        <GuideSpotlight top="91%" left="4%" width="92%" height="8%" label={ur ? 'ورک نیویگیشن' : 'Work navigation'} />
      </GuideScreenshot>
      <div className="ws-guide-callouts">
        <GuideCallout icon="01" title={ur ? 'روزانہ کام' : 'Daily work'} tone="blue">{ur ? 'کام کی نئی انٹریز شامل کریں اور پیس کے حساب سے قابلِ ادائیگی رقم دیکھیں۔' : 'Add daily work entries and track piece-based payable amounts.'}</GuideCallout>
        <GuideCallout icon="02" title={ur ? 'ورک ہاؤس' : 'Work House'} tone="mint">{ur ? 'اپنے روزانہ، ہفتہ وار اور ماہانہ کام کا ریکارڈ دیکھیں۔' : 'Review daily, weekly and monthly work records.'}</GuideCallout>
        <GuideCallout icon="03" title={ur ? 'ٹیم اور ادائیگیاں' : 'Teams & payments'} tone="peach">{ur ? 'ٹیموں اور ادائیگیوں کی ہسٹری ایک جگہ منظم رکھیں۔' : 'Keep team workflows and payment history organized.'}</GuideCallout>
        <GuideCallout icon="04" title={ur ? 'ورک موڈ' : 'Work mode'} tone="violet">{ur ? 'اپنی ضرورت کے مطابق کام کا موڈ منتخب کریں۔' : 'Choose the work mode that matches your setup.'}</GuideCallout>
      </div>
    </section>
  );
}
