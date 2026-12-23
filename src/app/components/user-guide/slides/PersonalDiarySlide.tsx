import { GuideCallout } from '../GuideCallout';
import { GuideScreenshot } from '../GuideScreenshot';
import { GuideSpotlight } from '../GuideSpotlight';

interface SlideProps { language: 'ur' | 'en'; }

export function PersonalDiarySlide({ language }: SlideProps) {
  const ur = language === 'ur';
  return (
    <section className="ws-guide-slide ws-guide-slide--diary" aria-label={ur ? 'ذاتی ڈائری کا رہنما' : 'Personal Diary guide'}>
      <div className="ws-guide-slide-heading">
        <span className="ws-guide-module-tag">{ur ? '۰۵ · ذاتی ڈائری' : '05 · PERSONAL DIARY'}</span>
        <h2>{ur ? 'اپنے ذاتی نوٹس محفوظ رکھیں۔' : 'Keep your personal notes organized.'}</h2>
        <p>{ur ? 'اپنے خیالات، اہم نوٹس اور یاد دہانیاں نجی ڈائری میں محفوظ کریں۔' : 'Keep your thoughts, important notes and reminders in your private diary.'}</p>
      </div>
      <GuideScreenshot
        src="/guide/diary/Screenshot_20261223-162428.webp"
        language={language}
        alt={ur ? 'ذاتی ڈائری کا کیلنڈر، یاد دہانیاں اور نوٹس' : 'Personal Diary calendar, reminders and notes'}
        shots={[
          { src: '/guide/diary/Screenshot_20261223-162428.webp', alt: ur ? 'ذاتی ڈائری کا کیلنڈر، یاد دہانیاں اور نوٹس' : 'Personal Diary calendar, reminders and notes', label: ur ? 'ذاتی ڈائری' : 'Personal Diary' },
        ]}
      >
        <GuideSpotlight top="8%" left="4%" width="92%" height="16%" label={ur ? 'نجی ڈائری' : 'Private diary'} />
        <GuideSpotlight top="39%" left="4%" width="92%" height="13%" label={ur ? 'ٹائم لائن، کیلنڈر اور نیا نوٹ' : 'Timeline, Calendar & Add'} />
        <GuideSpotlight top="56%" left="4%" width="92%" height="29%" label={ur ? 'یاد دہانیاں' : 'Reminders'} />
      </GuideScreenshot>
      <div className="ws-guide-callouts">
        <GuideCallout icon="01" title={ur ? 'ذاتی اندراجات' : 'Personal entries'} tone="peach">{ur ? 'اپنے روزانہ کے خیالات اور اہم نوٹس ڈائری میں لکھیں۔' : 'Save daily thoughts and important notes in your diary.'}</GuideCallout>
        <GuideCallout icon="02" title={ur ? 'کیلنڈر اور یاد دہانیاں' : 'Calendar & reminders'} tone="violet">{ur ? 'کیلنڈر میں تاریخیں دیکھیں اور اپنی یاد دہانیاں منظم کریں۔' : 'Review dates in the calendar and manage reminders.'}</GuideCallout>
        <GuideCallout icon="03" title={ur ? 'نجی جگہ' : 'Private space'} tone="mint">{ur ? 'اپنے ذاتی نوٹس اپنی ڈائری میں محفوظ رکھیں۔' : 'Keep your personal notes in your private diary.'}</GuideCallout>
      </div>
    </section>
  );
}
