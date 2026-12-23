import { useState, type ReactNode } from 'react';

export interface GuideShot {
  src: string;
  alt: string;
  label: string;
}

interface GuideScreenshotProps {
  src: string;
  alt: string;
  shots?: GuideShot[];
  language?: 'ur' | 'en';
  children?: ReactNode;
}

function ScreenshotImage({ src, alt, language }: { src: string; alt: string; language: 'ur' | 'en' }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return <div className="ws-guide-screenshot-pending" role="note"><span aria-hidden="true">▧</span><strong>{language === 'ur' ? 'اسکرین شاٹ دستیاب نہیں' : 'Screenshot unavailable'}</strong><small>{src}</small></div>;
  }
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />;
}

export function GuideScreenshot({ src, alt, shots = [], language = 'en', children }: GuideScreenshotProps) {
  const gallery = shots.length > 0 ? shots : [{ src, alt, label: 'Main screen' }];
  const countClass = `ws-guide-collage--count-${Math.min(gallery.length, 5)}`;

  return (
    <div className={`ws-guide-collage ${countClass}`} aria-label={language === 'ur' ? `${gallery.length} اصل اسکرین شاٹس` : `${gallery.length} real app screenshots`}>
      {gallery.map((shot, index) => (
        <figure key={shot.src} className={`ws-guide-collage-item ${index === 0 ? 'is-hero' : ''}`}>
          <div className="ws-guide-collage-image">
            <ScreenshotImage src={shot.src} alt={shot.alt} language={language} />
            {index === 0 && children}
          </div>
          <figcaption><span>{String(index + 1).padStart(2, '0')}</span>{shot.label}</figcaption>
        </figure>
      ))}
    </div>
  );
}
