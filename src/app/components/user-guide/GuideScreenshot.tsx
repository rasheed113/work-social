import { useState, type ReactNode } from 'react';

interface GuideScreenshotProps {
  src: string;
  alt: string;
  children?: ReactNode;
}

export function GuideScreenshot({ src, alt, children }: GuideScreenshotProps) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="ws-guide-screenshot">
      {!failed ? (
        <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <div className="ws-guide-screenshot-pending" role="note">
          <span aria-hidden="true">▧</span>
          <strong>Real app screenshot pending</strong>
          <small>Add the screenshot at <code>{src}</code></small>
        </div>
      )}
      {!failed && children}
    </div>
  );
}
