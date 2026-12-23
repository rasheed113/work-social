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
  children?: ReactNode;
}

function ScreenshotImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return <div className="ws-guide-screenshot-pending" role="note"><span aria-hidden="true">▧</span><strong>Screenshot unavailable</strong><small>{src}</small></div>;
  }
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />;
}

export function GuideScreenshot({ src, alt, shots = [], children }: GuideScreenshotProps) {
  const gallery = shots.length > 0 ? shots : [{ src, alt, label: 'Main screen' }];
  const countClass = `ws-guide-collage--count-${Math.min(gallery.length, 5)}`;

  return (
    <div className={`ws-guide-collage ${countClass}`} aria-label={`${gallery.length} real app screenshots`}>
      {gallery.map((shot, index) => (
        <figure key={shot.src} className={`ws-guide-collage-item ${index === 0 ? 'is-hero' : ''}`}>
          <div className="ws-guide-collage-image">
            <ScreenshotImage src={shot.src} alt={shot.alt} />
            {index === 0 && children}
          </div>
          <figcaption><span>{String(index + 1).padStart(2, '0')}</span>{shot.label}</figcaption>
        </figure>
      ))}
    </div>
  );
}
