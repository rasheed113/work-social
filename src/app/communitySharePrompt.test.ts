import assert from 'node:assert/strict';
import {
  markCommunitySharePromptSeen,
  SHARE_DISMISSED_KEY,
  SHARE_SNOOZED_UNTIL_KEY,
  SHARE_SNOOZE_MS,
  shouldShowCommunitySharePrompt,
  snoozeCommunitySharePrompt,
} from './communitySharePrompt';

class MemoryStorage {
  private values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
}

const now = 1_800_000_000_000;
const storage = new MemoryStorage();

assert.equal(shouldShowCommunitySharePrompt(storage, now), true, 'prompt is eligible when there is no prior dismissal');
snoozeCommunitySharePrompt(storage, now);
assert.equal(storage.getItem(SHARE_SNOOZED_UNTIL_KEY), String(now + SHARE_SNOOZE_MS), 'Maybe Later stores a seven-day cooldown');
assert.equal(shouldShowCommunitySharePrompt(storage, now + SHARE_SNOOZE_MS - 1), false, 'prompt stays hidden before cooldown expiry');
assert.equal(shouldShowCommunitySharePrompt(storage, now + SHARE_SNOOZE_MS), true, 'prompt becomes eligible at cooldown expiry');

markCommunitySharePromptSeen(storage);
assert.equal(storage.getItem(SHARE_DISMISSED_KEY), '1', 'successful share records permanent dismissal');
assert.equal(shouldShowCommunitySharePrompt(storage, now + SHARE_SNOOZE_MS * 4), false, 'successful share suppresses future prompts permanently');

console.log('communitySharePrompt.test.ts: all assertions passed');
