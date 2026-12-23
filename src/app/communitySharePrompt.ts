export const SHARE_DISMISSED_KEY = 'work-social:community-share-dismissed';
export const SHARE_SNOOZED_UNTIL_KEY = 'work-social:community-share-snoozed-until';
export const SHARE_SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

export type PromptStorage = Pick<Storage, 'getItem' | 'setItem'>;

export function shouldShowCommunitySharePrompt(storage: PromptStorage, now = Date.now()) {
  try {
    if (storage.getItem(SHARE_DISMISSED_KEY) === '1') return false;
    const snoozedUntil = Number(storage.getItem(SHARE_SNOOZED_UNTIL_KEY) || 0);
    return !Number.isFinite(snoozedUntil) || now >= snoozedUntil;
  } catch {
    return true;
  }
}

export function snoozeCommunitySharePrompt(storage: PromptStorage, now = Date.now()) {
  try {
    storage.setItem(SHARE_SNOOZED_UNTIL_KEY, String(now + SHARE_SNOOZE_MS));
  } catch {
    // The prompt still closes for this visit when storage is unavailable.
  }
}

export function markCommunitySharePromptSeen(storage: PromptStorage) {
  try {
    storage.setItem(SHARE_DISMISSED_KEY, '1');
  } catch {
    // The prompt still closes for this visit when storage is unavailable.
  }
}
