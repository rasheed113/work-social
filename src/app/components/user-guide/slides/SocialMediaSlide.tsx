import { GuideCallout } from '../GuideCallout';
import { GuideScreenshot } from '../GuideScreenshot';
import { GuideSpotlight } from '../GuideSpotlight';

interface SlideProps { language: 'ur' | 'en'; }

export function SocialMediaSlide({ language }: SlideProps) {
  const ur = language === 'ur';
  return (
    <section className="ws-guide-slide ws-guide-slide--social" aria-label={ur ? 'سوشل میڈیا رہنما' : 'Social Media guide'}>
      <div className="ws-guide-slide-heading">
        <span className="ws-guide-module-tag">{ur ? '۰۱ · سوشل میڈیا' : '01 · SOCIAL MEDIA'}</span>
        <h2>{ur ? 'اپنی کمیونٹی سے جڑے رہیں۔' : 'Stay connected with your community.'}</h2>
        <p>{ur ? 'سوشل ہوم، مارکیٹ پلیس، دوستوں، اطلاعات اور پروفائل تک ایک ہی جگہ سے رسائی حاصل کریں۔' : 'Explore Social Home, Marketplace, Friends, Notifications and your Profile in one place.'}</p>
      </div>
      <GuideScreenshot
        src="/guide/social/Screenshot_20261223-123023.webp"
        language={language}
        alt={ur ? 'ورک سوشل ہوم اسکرین' : 'Work Social Home screen'}
        shots={[
          { src: '/guide/social/Screenshot_20261223-123023.webp', alt: ur ? 'ورک سوشل ہوم اسکرین' : 'Work Social Home screen', label: ur ? 'ہوم' : 'Home' },
          { src: '/guide/social/Screenshot_20261223-123033.webp', alt: ur ? 'مارکیٹ پلیس اسکرین' : 'Marketplace screen', label: ur ? 'مارکیٹ پلیس' : 'Marketplace' },
          { src: '/guide/social/Screenshot_20261223-123038.webp', alt: ur ? 'دوستوں کی اسکرین' : 'Friends screen', label: ur ? 'دوست' : 'Friends' },
          { src: '/guide/social/Screenshot_20261223-123041.webp', alt: ur ? 'اطلاعات کی اسکرین' : 'Notifications screen', label: ur ? 'اطلاعات' : 'Notifications' },
          { src: '/guide/social/Screenshot_20261223-123047.webp', alt: ur ? 'پروفائل اسکرین' : 'Profile screen', label: ur ? 'پروفائل' : 'Profile' },
        ]}
      >
        <GuideSpotlight top="8%" left="4%" width="92%" height="6%" label={ur ? 'دعوت، چیٹ اور مینو' : 'Invite, Chat & menu'} />
        <GuideSpotlight top="29%" left="6%" width="53%" height="9%" label={ur ? 'پیجز' : 'Pages'} />
        <GuideSpotlight top="41%" left="3%" width="94%" height="8%" label={ur ? 'اسٹوریز' : 'Stories'} />
        <GuideSpotlight top="50%" left="3%" width="94%" height="10%" label={ur ? 'پوسٹ بنائیں' : 'Create a post'} />
        <GuideSpotlight top="64%" left="3%" width="94%" height="13%" label={ur ? 'کمیونٹی فیڈ' : 'Community feed'} />
        <GuideSpotlight top="92%" left="3%" width="94%" height="7%" label={ur ? 'نیچے کی نیویگیشن' : 'Bottom navigation'} />
      </GuideScreenshot>
      <div className="ws-guide-callouts">
        <GuideCallout icon="01" title={ur ? 'پیجز' : 'Pages'} tone="peach">{ur ? 'کمیونٹیز اور عوامی پیجز دیکھیں اور ان سے جڑیں۔' : 'Explore communities and public Pages.'}</GuideCallout>
        <GuideCallout icon="02" title={ur ? 'اسٹوریز' : 'Stories'} tone="violet">{ur ? 'دوستوں کی اسٹوریز دیکھیں اور اپنی اسٹوری شیئر کریں۔' : 'View friends’ Stories and share your own.'}</GuideCallout>
        <GuideCallout icon="03" title={ur ? 'پوسٹ بنائیں' : 'Create a post'} tone="blue">{ur ? 'تصاویر اور اپ ڈیٹس اپنی کمیونٹی کے ساتھ شیئر کریں۔' : 'Share photos and updates with your community.'}</GuideCallout>
        <GuideCallout icon="04" title={ur ? 'کمیونٹی فیڈ' : 'Community feed'} tone="mint">{ur ? 'پوسٹس دیکھیں اور لائک، تبصرہ یا شیئر کریں۔' : 'Browse posts and use Like, Comment and Share.'}</GuideCallout>
        <GuideCallout icon="05" title={ur ? 'نیچے کی نیویگیشن' : 'Bottom navigation'} tone="cyan">{ur ? 'ہوم، مارکیٹ پلیس، دوستوں، اطلاعات اور پروفائل کے درمیان جائیں۔' : 'Move between Home, Marketplace, Friends, Notifications and Profile.'}</GuideCallout>
        <GuideCallout icon="06" title={ur ? 'اوپر کے شارٹ کٹس' : 'Header shortcuts'} tone="violet">{ur ? 'دعوت بھیجیں، چیٹ کھولیں یا مینو سے دوسرے ورک اسپیس تک جائیں۔' : 'Invite people, open Chat or switch workspaces from the menu.'}</GuideCallout>
      </div>
    </section>
  );
}
