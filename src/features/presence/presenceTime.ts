const MAX_FUTURE_CLOCK_SKEW_MS = 120_000;

export function formatLastSeen(value: string, now = Date.now()): string {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return 'recently';
  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? 'day' : 'days'} ago`;
}

export function isPresenceOnline(value: string | null, now = Date.now()): boolean {
  if (!value) return false;
  const timestamp = new Date(value).getTime();
  const age = now - timestamp;
  // Supabase timestamps are server-generated; allow modest device/server clock
  // skew while still rejecting implausibly future-dated presence records.
  return Number.isFinite(timestamp) && age <= 90_000 && age >= -MAX_FUTURE_CLOCK_SKEW_MS;
}
