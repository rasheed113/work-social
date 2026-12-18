import assert from 'node:assert/strict';
import { formatLastSeen, isPresenceOnline } from './presenceTime';

const now = Date.parse('2026-12-18T12:00:00.000Z');
assert.equal(formatLastSeen(new Date(now - 30_000).toISOString(), now), 'just now');
assert.equal(formatLastSeen(new Date(now - 60_000).toISOString(), now), '1 minute ago');
assert.equal(formatLastSeen(new Date(now - 3 * 60_000).toISOString(), now), '3 minutes ago');
assert.equal(formatLastSeen(new Date(now - 60 * 60_000).toISOString(), now), '1 hour ago');
assert.equal(formatLastSeen(new Date(now - 24 * 60 * 60_000).toISOString(), now), '1 day ago');
assert.equal(formatLastSeen(new Date(now - 7 * 24 * 60 * 60_000).toISOString(), now), '7 days ago');
assert.equal(isPresenceOnline(new Date(now - 60_000).toISOString(), now), true);
assert.equal(isPresenceOnline(new Date(now - 91_000).toISOString(), now), false);
assert.equal(isPresenceOnline(null, now), false);
console.log('online presence time tests passed');
