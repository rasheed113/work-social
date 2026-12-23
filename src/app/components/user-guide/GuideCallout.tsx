interface GuideCalloutProps {
  icon: string;
  title: string;
  children: string;
  tone?: 'violet' | 'blue' | 'mint' | 'peach' | 'cyan';
}

export function GuideCallout({ icon, title, children, tone = 'blue' }: GuideCalloutProps) {
  return (
    <article className={`ws-guide-callout ws-guide-callout--${tone}`}>
      <span className="ws-guide-callout-icon" aria-hidden="true">{icon}</span>
      <div><h3>{title}</h3><p>{children}</p></div>
    </article>
  );
}
