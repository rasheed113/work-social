import { useEffect, useMemo, useState } from 'react';

type WSDatePickerProps = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  maxDate?: string;
  includeTime?: boolean;
  ariaLabel?: string;
  id?: string;
  className?: string;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
  triggerRef?: (element: HTMLButtonElement | null) => void;
};

const pad = (value: number) => String(value).padStart(2, '0');
const dateKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const parseDate = (value: string) => {
  const match = value.match(/^(\\d{4})-(\\d{2})-(\\d{2})/);
  if (!match) return null;
  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return date.getFullYear() === Number(year) && date.getMonth() === Number(month) - 1 && date.getDate() === Number(day) ? date : null;
};
const formatDate = (date: Date) => date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

export function WSDatePicker({
  value,
  onChange,
  disabled = false,
  placeholder = 'Select date',
  maxDate,
  includeTime = false,
  ariaLabel = 'Choose date',
  id,
  className,
  ariaInvalid,
  ariaDescribedBy,
  triggerRef,
}: WSDatePickerProps) {
  const selectedDate = parseDate(value);
  const selectedTime = includeTime && /^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}$/.test(value) ? value.slice(11, 16) : '09:00';
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const initial = selectedDate ?? new Date();
    return new Date(initial.getFullYear(), initial.getMonth(), 1);
  });

  useEffect(() => {
    if (selectedDate) setVisibleMonth(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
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

  const max = maxDate ? parseDate(maxDate) : null;
  const monthLabel = visibleMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const emit = (date: string, time = selectedTime) => onChange(includeTime ? `${date}T${time}` : date);

  return <div className={["ws-date-picker", className].filter(Boolean).join(" ")}>
    <style>{`
      .ws-date-picker{display:grid;gap:8px;min-width:0;font-family:'Poppins',sans-serif}
      .ws-date-picker__trigger{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:9px 12px;border:1px solid #D1D5DB;border-radius:12px;background:#FFFFFF;color:#111827;font:inherit;font-size:13px;font-weight:700;text-align:left;cursor:pointer;box-sizing:border-box}
      .ws-date-picker__trigger:focus-visible,.ws-date-picker__nav button:focus-visible,.ws-date-picker__day:focus-visible{outline:3px solid rgba(37,99,235,.2);outline-offset:1px;border-color:#2563EB}
      .ws-date-picker__icon{display:grid;place-items:center;width:28px;height:28px;flex:0 0 28px;border-radius:9px;background:#EFF6FF;color:#2563EB;font-size:16px}
      .ws-date-picker__value{flex:1;min-width:0;color:#111827}.ws-date-picker__value.is-placeholder{color:#9CA3AF;font-weight:600}
      .ws-date-picker__chevron{color:#6B7280;font-size:16px}
      .ws-date-picker__panel{position:relative;width:100%;box-sizing:border-box;margin-top:2px;padding:13px;border:1px solid #E5E7EB;border-radius:16px;background:#FFFFFF;box-shadow:0 8px 22px rgba(17,24,39,.09)}
      .ws-date-picker__heading{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}
      .ws-date-picker__heading strong{display:block;color:#111827;font-size:15px;font-weight:850}
      .ws-date-picker__eyebrow{display:block;margin-bottom:3px;color:#2563EB;font-size:9px;font-weight:900;letter-spacing:.12em}
      .ws-date-picker__nav{display:flex;gap:4px}.ws-date-picker__nav button{width:32px;height:32px;border:1px solid #E5E7EB;border-radius:9px;background:#F8F9FA;color:#374151;font-size:17px;font-weight:800;cursor:pointer}
      .ws-date-picker__weekdays,.ws-date-picker__days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
      .ws-date-picker__weekdays{margin-bottom:5px;color:#6B7280;font-size:10px;font-weight:850;text-align:center}
      .ws-date-picker__weekdays span{padding:5px 0}
      .ws-date-picker__day{min-width:0;min-height:36px;border:1px solid transparent;border-radius:9px;background:#FFFFFF;color:#374151;font:inherit;font-size:12px;font-weight:650;cursor:pointer}
      .ws-date-picker__day.outside{color:#9CA3AF}.ws-date-picker__day.today{border-color:#BFDBFE;color:#1D4ED8;font-weight:850}
      .ws-date-picker__day.selected{border-color:#2563EB;background:#2563EB;color:#FFFFFF;font-weight:900}
      .ws-date-picker__day:disabled{color:#D1D5DB;background:#F9FAFB;cursor:not-allowed}
      .ws-date-picker__footer{display:flex;justify-content:space-between;gap:8px;margin-top:11px;padding-top:10px;border-top:1px solid #F3F4F6}
      .ws-date-picker__footer button{min-height:36px;padding:7px 13px;border:1px solid #E5E7EB;border-radius:999px;background:#F8F9FA;color:#4B5563;font:inherit;font-size:11px;font-weight:800;cursor:pointer}
      .ws-date-picker__footer button:last-child{border-color:#2563EB;background:#2563EB;color:#FFFFFF}
      .ws-date-picker__time{display:grid;gap:5px;color:#374151;font-size:11px;font-weight:800}
      .ws-date-picker__time input{width:100%;min-height:42px;box-sizing:border-box;padding:7px 10px;border:1px solid #D1D5DB;border-radius:11px;background:#FFFFFF;color:#111827;font:inherit;font-size:13px}
      @media(max-width:380px){.ws-date-picker__panel{padding:10px}.ws-date-picker__day{min-height:33px;font-size:11px}}
    `}</style>
    <button ref={triggerRef} id={id} type="button" className="ws-date-picker__trigger" aria-haspopup="dialog" aria-expanded={open} aria-label={ariaLabel} aria-invalid={ariaInvalid} aria-describedby={ariaDescribedBy} disabled={disabled} onClick={() => setOpen(current => !current)}>
      <span className="ws-date-picker__icon" aria-hidden="true">▦</span>
      <span className={selectedDate ? 'ws-date-picker__value' : 'ws-date-picker__value is-placeholder'}>{selectedDate ? `${formatDate(selectedDate)}${includeTime ? ` · ${selectedTime}` : ''}` : placeholder}</span>
      <span className="ws-date-picker__chevron" aria-hidden="true">⌄</span>
    </button>
    {open && <div className="ws-date-picker__panel" role="dialog" aria-label={ariaLabel}>
      <div className="ws-date-picker__heading">
        <div><span className="ws-date-picker__eyebrow">SELECT DATE</span><strong>{monthLabel}</strong></div>
        <div className="ws-date-picker__nav">
          <button type="button" aria-label="Previous year" onClick={() => setVisibleMonth(current => new Date(current.getFullYear() - 1, current.getMonth(), 1))}>«</button>
          <button type="button" aria-label="Previous month" onClick={() => setVisibleMonth(current => new Date(current.getFullYear(), current.getMonth() - 1, 1))}>‹</button>
          <button type="button" aria-label="Next month" onClick={() => setVisibleMonth(current => new Date(current.getFullYear(), current.getMonth() + 1, 1))}>›</button>
          <button type="button" aria-label="Next year" onClick={() => setVisibleMonth(current => new Date(current.getFullYear() + 1, current.getMonth(), 1))}>»</button>
        </div>
      </div>
      <div className="ws-date-picker__weekdays">{['Su','Mo','Tu','We','Th','Fr','Sa'].map(day => <span key={day}>{day}</span>)}</div>
      <div className="ws-date-picker__days">{days.map(day => {
        const iso = dateKey(day);
        const isSelected = iso === (selectedDate ? dateKey(selectedDate) : '');
        const isCurrentMonth = day.getMonth() === visibleMonth.getMonth();
        const isToday = iso === dateKey(new Date());
        const isAfterMax = Boolean(max && day.getTime() > max.getTime());
        return <button key={iso} type="button" disabled={isAfterMax} aria-pressed={isSelected} className={['ws-date-picker__day', !isCurrentMonth ? 'outside' : '', isToday ? 'today' : '', isSelected ? 'selected' : ''].filter(Boolean).join(' ')} onClick={() => { emit(iso); if (!includeTime) setOpen(false); }}>{day.getDate()}</button>;
      })}</div>
      {includeTime && <label className="ws-date-picker__time">Time<input type="time" value={selectedTime} disabled={disabled} onChange={event => { if (selectedDate) emit(dateKey(selectedDate), event.target.value); }} /></label>}
      <div className="ws-date-picker__footer">
        <button type="button" onClick={() => { onChange(''); setOpen(false); }}>Clear</button>
        <button type="button" onClick={() => setOpen(false)}>Done</button>
      </div>
    </div>}
  </div>;
}
