import type { Language } from '../../i18n/types';

const MAX_FUTURE_CLOCK_SKEW_MS = 120_000;

const relativeTimeLabels: Record<Language, {
  recently: string;
  justNow: string;
  minute: string;
  minutes: string;
  hour: string;
  hours: string;
  day: string;
  days: string;
  ago: string;
}> = {
  en: { recently: 'recently', justNow: 'just now', minute: 'minute', minutes: 'minutes', hour: 'hour', hours: 'hours', day: 'day', days: 'days', ago: 'ago' },
  ur: { recently: 'حال ہی میں', justNow: 'ابھی ابھی', minute: 'منٹ', minutes: 'منٹ', hour: 'گھنٹہ', hours: 'گھنٹے', day: 'دن', days: 'دن', ago: 'پہلے' },
};

export function formatLastSeen(value: string, now = Date.now(), language: Language = 'en'): string {
  const timestamp = new Date(value).getTime();
  const labels = relativeTimeLabels[language];
  if (!Number.isFinite(timestamp)) return labels.recently;
  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (seconds < 60) return labels.justNow;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} ${minutes === 1 ? labels.minute : labels.minutes} ${labels.ago}`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? labels.hour : labels.hours} ${labels.ago}`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? labels.day : labels.days} ${labels.ago}`;
}

export function isPresenceOnline(value: string | null, now = Date.now()): boolean {
  if (!value) return false;
  const timestamp = new Date(value).getTime();
  const age = now - timestamp;
  // Supabase timestamps are server-generated; allow modest device/server clock
  // skew while still rejecting implausibly future-dated presence records.
  return Number.isFinite(timestamp) && age <= 90_000 && age >= -MAX_FUTURE_CLOCK_SKEW_MS;
}
