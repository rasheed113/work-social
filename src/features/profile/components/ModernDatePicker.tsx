import { useEffect, useMemo, useState } from 'react';

interface ModernDatePickerProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

const pad = (value: number) => String(value).padStart(2, '0');
const toIso = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const parseIso = (value: string) => {
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
};

export function ModernDatePicker({ value, onChange, disabled = false }: ModernDatePickerProps) {
  const selectedDate = parseIso(value);
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const initial = selectedDate ?? new Date();
    return new Date(initial.getFullYear(), initial.getMonth(), 1);
  });

  useEffect(() => {
    const parsed = parseIso(value);
    if (parsed) setVisibleMonth(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
  }, [value]);

  const days = useMemo(() => {
    const first = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
    const start = new Date(first);
    start.setDate(1 - first.getDay());
    return Array.from({ length: 42 }, (_, index) => {
      const day = new Date(start);
      day.setDate(start.getDate() + index);
      return day;
    });
  }, [visibleMonth]);

  const changeMonth = (amount: number) => setVisibleMonth(current => new Date(current.getFullYear(), current.getMonth() + amount, 1));
  const monthLabel = visibleMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  return <div className="modern-date-picker">
    <button type="button" className="modern-date-trigger" aria-haspopup="dialog" aria-expanded={open} disabled={disabled} onClick={() => setOpen(current => !current)}>
      <span className="modern-date-icon" aria-hidden="true">▦</span>
      <span className={value ? 'modern-date-value' : 'modern-date-placeholder'}>{selectedDate ? selectedDate.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : 'Select your date of birth'}</span>
      <span className="modern-date-chevron" aria-hidden="true">⌄</span>
    </button>
    {open && <div className="modern-calendar-popover" role="dialog" aria-label="Choose date of birth">
      <div className="modern-calendar-heading">
        <div><span className="modern-calendar-eyebrow">DATE OF BIRTH</span><strong>{monthLabel}</strong></div>
        <div className="modern-calendar-nav">
          <button type="button" aria-label="Previous year" onClick={() => setVisibleMonth(current => new Date(current.getFullYear() - 1, current.getMonth(), 1))}>«</button>
          <button type="button" aria-label="Previous month" onClick={() => changeMonth(-1)}>‹</button>
          <button type="button" aria-label="Next month" onClick={() => changeMonth(1)}>›</button>
          <button type="button" aria-label="Next year" onClick={() => setVisibleMonth(current => new Date(current.getFullYear() + 1, current.getMonth(), 1))}>»</button>
        </div>
      </div>
      <div className="modern-calendar-weekdays">{['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => <span key={day}>{day}</span>)}</div>
      <div className="modern-calendar-days">
        {days.map(day => {
          const iso = toIso(day);
          const isSelected = iso === value;
          const isCurrentMonth = day.getMonth() === visibleMonth.getMonth();
          const today = new Date();
          today.setHours(23, 59, 59, 999);
          const isToday = iso === toIso(new Date());
          const isFuture = day.getTime() > today.getTime();
          return <button key={iso} type="button" disabled={isFuture} className={['modern-calendar-day', !isCurrentMonth ? 'outside' : '', isSelected ? 'selected' : '', isToday ? 'today' : ''].filter(Boolean).join(' ')} aria-pressed={isSelected} onClick={() => { onChange(iso); setOpen(false); }}>{day.getDate()}</button>;
        })}
      </div>
      <div className="modern-calendar-footer">
        <button type="button" className="modern-calendar-clear" onClick={() => { onChange(''); setOpen(false); }}>Clear</button>
        <button type="button" className="modern-calendar-done" onClick={() => setOpen(false)}>Done</button>
      </div>
    </div>}
  </div>;
}
