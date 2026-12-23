import { GuideCallout } from '../GuideCallout';
import { GuideScreenshot } from '../GuideScreenshot';
import { GuideSpotlight } from '../GuideSpotlight';

interface SlideProps { language: 'ur' | 'en'; }

export function InboxAISlide({ language }: SlideProps) {
  const ur = language === 'ur';
  return (
    <section className="ws-guide-slide ws-guide-slide--inbox-ai" aria-label={ur ? 'ان باکس اور اے آئی کا رہنما' : 'Inbox and AI guide'}>
      <div className="ws-guide-slide-heading">
        <span className="ws-guide-module-tag">{ur ? '۰۴ · ان باکس اور اے آئی' : '04 · INBOX & AI'}</span>
        <h2>{ur ? 'گفتگو اور ذہین مدد، ایک ہی جگہ۔' : 'Conversations and smart help, together.'}</h2>
        <p>{ur ? 'دوستوں اور ٹیموں سے بات کریں اور ضرورت کے وقت Work Social AI سے مدد لیں۔' : 'Chat with friends and teams, and get help from Work Social AI when needed.'}</p>
      </div>
      <GuideScreenshot
        src="/guide/inbox-ai/Screenshot_20261223-155803 (1).webp"
        language={language}
        alt={ur ? 'ان باکس، گروپ بنانے اور گفتگو کی فہرست' : 'Inbox, create group and conversation list'}
        shots={[
          { src: '/guide/inbox-ai/Screenshot_20261223-155803 (1).webp', alt: ur ? 'ان باکس اور گفتگو' : 'Inbox and conversations', label: ur ? 'ان باکس' : 'Inbox' },
          { src: '/guide/inbox-ai/Screenshot_20261223-155817 (1).webp', alt: ur ? 'شیئر کیے گئے میڈیا کے ساتھ چیٹ' : 'Chat conversation with shared media', label: ur ? 'چیٹ' : 'Chat' },
        ]}
      >
        <GuideSpotlight top="10%" left="57%" width="38%" height="8%" label={ur ? 'گروپ بنائیں' : 'Create group'} />
        <GuideSpotlight top="22%" left="5%" width="90%" height="8%" label={ur ? 'لوگ تلاش کریں' : 'Search people'} />
        <GuideSpotlight top="32%" left="4%" width="92%" height="48%" label={ur ? 'گفتگو کی فہرست' : 'Conversation list'} />
        <GuideSpotlight top="87%" left="4%" width="92%" height="9%" label={ur ? 'چیٹ، اپ ڈیٹس، کالز اور اے آئی' : 'Chats, Updates, Calls & AI'} />
      </GuideScreenshot>
      <div className="ws-guide-callouts">
        <GuideCallout icon="01" title={ur ? 'ان باکس اور گروپس' : 'Inbox & groups'} tone="cyan">{ur ? 'براہِ راست اور گروپ چیٹس میں پیغامات اور میڈیا شیئر کریں۔' : 'Share messages and media in direct and group chats.'}</GuideCallout>
        <GuideCallout icon="02" title={ur ? 'لوگ تلاش کریں' : 'Find people'} tone="blue">{ur ? 'نام یا یوزرنیم سے لوگوں کو تلاش کریں۔' : 'Find people by name or username.'}</GuideCallout>
        <GuideCallout icon="03" title={ur ? 'اے آئی چیٹ' : 'AI Chat'} tone="violet">{ur ? 'اپنے کام سے متعلق رہنمائی اور مدد حاصل کریں۔' : 'Get guidance and assistance for your work.'}</GuideCallout>
      </div>
    </section>
  );
}
