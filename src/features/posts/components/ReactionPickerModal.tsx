import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export type ReactionPickerOption = { value: string; emoji: string; label: string };

export function ReactionPickerModal({
  open,
  title,
  options,
  selected,
  onSelect,
  onClose,
  initialCount = 4,
  disabled = false,
}: {
  open: boolean;
  title: string;
  options: ReactionPickerOption[];
  selected: string | null;
  onSelect: (value: string) => void;
  onClose: () => void;
  initialCount?: number;
  disabled?: boolean;
}) {
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    if (!open) {
      setShowAll(false);
      return;
    }
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open, onClose]);

  if (!open) return null;
  const visibleOptions = showAll ? options : options.slice(0, initialCount);

  return createPortal(
    <div
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
      style={{
        position: 'fixed', inset: 0, zIndex: 1200, display: 'grid', placeItems: 'center',
        padding: 18, background: 'rgba(24,32,56,.42)', backdropFilter: 'blur(7px)',
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{
          width: 'min(100%, 390px)', maxHeight: 'min(78dvh, 520px)', overflowY: 'auto',
          border: '1px solid rgba(203,213,238,.85)', borderRadius: 22, padding: 18,
          background: 'linear-gradient(145deg,#FFFFFF 0%,#F8F6FF 58%,#EFF6FF 100%)',
          boxShadow: '0 24px 70px rgba(26,35,68,.28)',
        }}
      >
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 15 }}>
          <div>
            <strong style={{ display: 'block', color: '#26334D', fontSize: 15, fontWeight: 850 }}>{title}</strong>
            <small style={{ display: 'block', marginTop: 3, color: '#7A849D', fontSize: 11 }}>Choose how you feel</small>
          </div>
          <button type="button" aria-label="Close reactions" onClick={onClose}
            style={{ width: 34, height: 34, border: '1px solid #E6E8F2', borderRadius: 11, background: '#FFFFFF', color: '#69738B', fontSize: 20, cursor: 'pointer' }}>×</button>
        </header>
        <div role="group" aria-label="Available reactions"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 9 }}>
          {visibleOptions.map((item) => {
            const active = selected === item.value;
            return <button key={item.value} type="button" disabled={disabled}
              aria-label={item.label} aria-pressed={active} title={item.label}
              onClick={() => onSelect(item.value)}
              style={{
                minHeight: 78, display: 'grid', placeItems: 'center', gap: 3, padding: '9px 5px',
                border: active ? '1.5px solid #8B83E8' : '1px solid #E6E8F2',
                borderRadius: 15, background: active ? 'linear-gradient(145deg,#F0EDFF,#EAF3FF)' : '#FFFFFF',
                boxShadow: active ? '0 5px 14px rgba(105,91,202,.14)' : '0 3px 10px rgba(40,56,100,.045)',
                cursor: disabled ? 'wait' : 'pointer', opacity: disabled ? .65 : 1,
              }}>
              <span aria-hidden="true" style={{ fontSize: 28, lineHeight: 1 }}>{item.emoji}</span>
              <span style={{ color: active ? '#5145A5' : '#58647D', fontSize: 10, fontWeight: 800 }}>{item.label}</span>
            </button>;
          })}
        </div>
        {options.length > initialCount && <button type="button" onClick={() => setShowAll(value => !value)}
          aria-expanded={showAll}
          style={{ width: '100%', minHeight: 40, marginTop: 12, border: '1px solid #DCE4F7', borderRadius: 12,
            background: 'linear-gradient(135deg,#F1EEFF,#EDF6FF)', color: '#4F61B4', fontSize: 12, fontWeight: 850, cursor: 'pointer' }}>
          {showAll ? 'Show less' : 'More reactions'}
        </button>}
      </section>
    </div>,
    document.body,
  );
}
