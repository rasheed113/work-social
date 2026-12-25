import { useCallback, useEffect, useState } from 'react';
import { useOverlayBack } from '../../navigationHistory';
import { useLanguage } from '../../../i18n/LanguageProvider';
import { ExpenseManagerSlide } from './slides/ExpenseManagerSlide';
import { InboxAISlide } from './slides/InboxAISlide';
import { PersonalDiarySlide } from './slides/PersonalDiarySlide';
import { SocialMediaSlide } from './slides/SocialMediaSlide';
import { WorkSlide } from './slides/WorkSlide';

interface WorkSocialUserGuideProps { userId: string; }
const slides = [SocialMediaSlide, WorkSlide, ExpenseManagerSlide, InboxAISlide, PersonalDiarySlide];

function storageKey(userId: string) {
  return `work-social:user-guide:v1:${userId}`;
}

export function WorkSocialUserGuide({ userId }: WorkSocialUserGuideProps) {
  const [visible, setVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const { language, setLanguage, status: languageStatus, t } = useLanguage();

  const close = useCallback(() => {
    setVisible(false);
    try { window.localStorage.setItem(storageKey(userId), 'seen'); } catch { /* The guide remains dismissible when storage is unavailable. */ }
  }, [userId]);

  useOverlayBack(visible, () => { close(); return true; });

  useEffect(() => {
    if (!userId) return;
    let observer: MutationObserver | undefined;
    let cancelled = false;
    const openWhenReady = () => {
      if (cancelled || document.querySelector('.ws-install-backdrop')) return false;
      setVisible(true);
      return true;
    };

    let alreadySeen = false;
    try { alreadySeen = window.localStorage.getItem(storageKey(userId)) === 'seen'; } catch { /* Treat unavailable storage as a first visit. */ }
    if (!alreadySeen && !openWhenReady()) {
      observer = new MutationObserver(() => {
        if (openWhenReady()) observer?.disconnect();
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }

    const reopen = () => { setActiveIndex(0); setVisible(true); };
    window.addEventListener('work-social:open-user-guide', reopen);
    return () => {
      cancelled = true;
      observer?.disconnect();
      window.removeEventListener('work-social:open-user-guide', reopen);
    };
  }, [userId]);

  useEffect(() => {
    if (!visible) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); close(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [visible, close]);

  if (!visible) return null;
  const Slide = slides[activeIndex];
  const isLast = activeIndex === slides.length - 1;
  const urdu = language === 'ur';

  return (
    <div className="ws-guide-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
      <section className="ws-guide-dialog" role="dialog" aria-modal="true" aria-labelledby="ws-guide-title" dir={urdu ? 'rtl' : 'ltr'}>
        <header className="ws-guide-header">
          <div className="ws-guide-brand">
            <span className="ws-guide-brand-mark" aria-hidden="true">WS</span>
            <div><strong id="ws-guide-title">{urdu ? 'ورک سوشل میں خوش آمدید' : 'Welcome to Work Social'}</strong><small>{urdu ? 'آپ کے تمام کاموں کے لیے ایک آسان رہنما' : 'Your workspace, one simple guide'}</small></div>
          </div>
          <div className="ws-guide-header-actions">
            <div className="ws-guide-language" role="group" aria-label={t('chooseLanguage')}>
              <button type="button" className={urdu ? 'is-active' : ''} aria-pressed={urdu} disabled={languageStatus === 'loading' || languageStatus === 'saving'} onClick={() => void setLanguage('ur')}>اردو</button>
              <button type="button" className={!urdu ? 'is-active' : ''} aria-pressed={!urdu} disabled={languageStatus === 'loading' || languageStatus === 'saving'} onClick={() => void setLanguage('en')}>English</button>
            </div>
            <button type="button" className="ws-guide-close" onClick={close} aria-label={urdu ? 'رہنما بند کریں' : 'Close user guide'}>×</button>
          </div>
        </header>
        {languageStatus === 'saving' && <p className="ws-guide-language-feedback" role="status">{t('languageSaving')}</p>}
        {languageStatus === 'save-error' && <p className="ws-guide-language-feedback is-error" role="alert">{t('languageSaveError')}</p>}

        <div className="ws-guide-progress" aria-label={urdu ? `مرحلہ ${activeIndex + 1} از ${slides.length}` : `Step ${activeIndex + 1} of ${slides.length}`}>
          {slides.map((_, index) => <span key={index} className={index <= activeIndex ? 'is-active' : ''} />)}
        </div>

        <div className="ws-guide-content">
          <Slide language={language} />
        </div>

        <footer className="ws-guide-footer">
          <span className="ws-guide-step">{String(activeIndex + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}</span>
          <div className="ws-guide-actions">
            {activeIndex > 0 && <button type="button" className="ws-guide-secondary" onClick={() => setActiveIndex(index => Math.max(0, index - 1))}>{urdu ? 'پچھلا' : 'Previous'}</button>}
            {!isLast
              ? <button type="button" className="ws-guide-primary" onClick={() => setActiveIndex(index => Math.min(slides.length - 1, index + 1))}>{urdu ? 'اگلا' : 'Next'} <span aria-hidden="true">→</span></button>
              : <button type="button" className="ws-guide-primary" onClick={close}>{urdu ? 'شروع کریں' : 'Get Started'} <span aria-hidden="true">✓</span></button>}
          </div>
        </footer>
      </section>
    </div>
  );
}
