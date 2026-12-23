import assert from 'node:assert/strict';
import {
  getInactivityReminderDecision,
  INACTIVITY_REMINDER_MS,
  INACTIVITY_REMINDER_ROLLOUT_AT,
} from './inactivityWelcomeBack';

const now = INACTIVITY_REMINDER_ROLLOUT_AT + INACTIVITY_REMINDER_MS;
const createdAt = new Date(now - INACTIVITY_REMINDER_MS + 1).toISOString();

assert.equal(
  getInactivityReminderDecision({ createdAt, now }).shouldShow,
  false,
  'a new account must not receive a reminder before 48 hours',
);
assert.equal(
  getInactivityReminderDecision({
    createdAt: new Date(now - INACTIVITY_REMINDER_MS).toISOString(),
    now,
  }).shouldShow,
  true,
  'the first reminder becomes eligible at exactly 48 hours after account creation',
);
assert.equal(
  getInactivityReminderDecision({
    createdAt,
    lastActiveAt: new Date(now - INACTIVITY_REMINDER_MS - 1).toISOString(),
    now,
  }).shouldShow,
  true,
  'last meaningful activity takes precedence over account creation time',
);
assert.equal(
  getInactivityReminderDecision({
    createdAt: new Date(now - INACTIVITY_REMINDER_MS * 3).toISOString(),
    lastActiveAt: new Date(now - 60_000).toISOString(),
    now,
  }).shouldShow,
  false,
  'recent activity prevents a reminder even when the account is old',
);
assert.equal(
  getInactivityReminderDecision({
    createdAt: new Date(INACTIVITY_REMINDER_ROLLOUT_AT - 1).toISOString(),
    now,
  }).shouldShow,
  false,
  'pre-existing accounts without activity history are not falsely treated as inactive',
);
assert.equal(
  getInactivityReminderDecision({ createdAt: 'invalid-date', now }).shouldShow,
  false,
  'invalid timestamps fail closed',
);

console.log('inactivityWelcomeBack.test.ts: all assertions passed');
