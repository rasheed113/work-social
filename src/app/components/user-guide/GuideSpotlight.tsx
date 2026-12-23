interface GuideSpotlightProps {
  top: string;
  left: string;
  width: string;
  height: string;
  label: string;
}

export function GuideSpotlight({ top, left, width, height, label }: GuideSpotlightProps) {
  return (
    <span
      className="ws-guide-spotlight"
      aria-hidden="true"
      style={{ top, left, width, height }}
    >
      <span>{label}</span>
    </span>
  );
}
