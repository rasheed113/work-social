export const INACTIVITY_REMINDER_HOURS = 48;
export const INACTIVITY_REMINDER_MS = INACTIVITY_REMINDER_HOURS * 60 * 60 * 1000;
export const INACTIVITY_REMINDER_ROLLOUT_AT = Date.parse('2026-12-23T00:00:00.000Z');
export const LAST_ACTIVE_METADATA_KEY = 'work_social_last_active_at';

export function getInactivityReminderDecision(input: {
  createdAt: string;
  lastActiveAt?: string | null;
  now?: number;
}) {
  const now = input.now ?? Date.now();
  const lastActive = input.lastActiveAt ? Date.parse(input.lastActiveAt) : Number.NaN;
  const created = Date.parse(input.createdAt);
  // Existing accounts predate this feature and have no historical activity
  // marker. Seed their first observation instead of treating account age as
  // inactivity; new accounts are measured from their actual creation time.
  const referenceTime = Number.isFinite(lastActive)
    ? lastActive
    : created >= INACTIVITY_REMINDER_ROLLOUT_AT ? created : Number.NaN;
  if (!Number.isFinite(referenceTime) || !Number.isFinite(now)) {
    return { shouldShow: false, referenceTime: null, elapsedMs: 0 };
  }
  const elapsedMs = Math.max(0, now - referenceTime);
  return {
    shouldShow: elapsedMs >= INACTIVITY_REMINDER_MS,
    referenceTime,
    elapsedMs,
  };
}
