import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../../i18n/LanguageProvider';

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
  const { t } = useLanguage();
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
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      style={{
        position: 'fixed', inset: 0, zIndex: 1200, display: 'grid', placeItems: 'center',
        padding: 12, background: 'rgba(15,23,42,.34)', backdropFilter: 'blur(5px)',
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{
          width: 'min(100%, 318px)', maxHeight: 'min(68dvh, 390px)', overflowY: 'auto',
          border: '1px solid rgba(218,225,242,.9)', borderRadius: 19, padding: 13,
          background: 'linear-gradient(145deg,#FFFFFF 0%,#FAF9FF 58%,#F2F7FF 100%)',
          boxShadow: '0 18px 52px rgba(24,35,70,.22)',
        }}
      >
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 11 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <span aria-hidden="true" style={{
              width: 27, height: 27, flex: '0 0 27px', display: 'grid', placeItems: 'center',
              borderRadius: 9, background: 'linear-gradient(145deg,#EDE9FE,#E0F2FE)', fontSize: 14,
            }}>✦</span>
            <strong style={{ color: '#25314B', fontSize: 13, fontWeight: 850, letterSpacing: '-.2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</strong>
          </div>
          <button type="button" aria-label={t('closeReactions')} onClick={onClose}
            style={{
              width: 28, height: 28, flex: '0 0 28px', display: 'grid', placeItems: 'center',
              border: '1px solid #E7EAF2', borderRadius: 9, background: '#FFFFFF',
              color: '#758098', fontSize: 18, lineHeight: 1, cursor: 'pointer',
            }}>×</button>
        </header>

        <div role="group" aria-label={t('availableReactions')}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 7 }}>
          {visibleOptions.map((item) => {
            const active = selected === item.value;
            return <button key={item.value} type="button" disabled={disabled}
              aria-label={item.label} aria-pressed={active} title={item.label}
              onClick={() => onSelect(item.value)}
              style={{
                minWidth: 0, minHeight: 61, display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center', gap: 3, padding: '6px 3px',
                border: active ? '1.5px solid #8B83E8' : '1px solid #E8EAF2',
                borderRadius: 12, background: active ? 'linear-gradient(145deg,#F0EDFF,#EAF3FF)' : 'rgba(255,255,255,.9)',
                boxShadow: active ? '0 4px 12px rgba(105,91,202,.13)' : '0 2px 7px rgba(40,56,100,.035)',
                cursor: disabled ? 'wait' : 'pointer', opacity: disabled ? .65 : 1,
                transition: 'transform .14s ease, border-color .14s ease, background .14s ease',
              }}>
              <span aria-hidden="true" style={{ fontSize: 23, lineHeight: 1 }}>{item.emoji}</span>
              <span style={{ color: active ? '#5145A5' : '#65708A', fontSize: 9, lineHeight: 1.2, fontWeight: 800 }}>{item.label}</span>
            </button>;
          })}
        </div>

        {options.length > initialCount && <button type="button" onClick={() => setShowAll(value => !value)}
          aria-expanded={showAll}
          style={{
            width: '100%', minHeight: 31, marginTop: 9, border: '1px solid #E1E5F2',
            borderRadius: 10, background: 'rgba(239,242,255,.78)', color: '#5965A9',
            fontSize: 10, fontWeight: 850, letterSpacing: '.1px', cursor: 'pointer',
          }}>
          {showAll ? t('showLess') : t('moreReactions')} <span aria-hidden="true">{showAll ? '⌃' : '＋'}</span>
        </button>}
      </section>
    </div>,
    document.body,
  );
}
