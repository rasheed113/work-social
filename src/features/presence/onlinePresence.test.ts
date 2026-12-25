import assert from 'node:assert/strict';
import { formatLastSeen, isPresenceOnline } from './presenceTime';
import { runPresenceHeartbeat } from './presenceHeartbeat';

const now = Date.parse('2026-12-18T12:00:00.000Z');
assert.equal(formatLastSeen(new Date(now - 30_000).toISOString(), now), 'just now');
assert.equal(formatLastSeen(new Date(now - 60_000).toISOString(), now), '1 minute ago');
assert.equal(formatLastSeen(new Date(now - 3 * 60_000).toISOString(), now), '3 minutes ago');
assert.equal(formatLastSeen(new Date(now - 60 * 60_000).toISOString(), now), '1 hour ago');
assert.equal(formatLastSeen(new Date(now - 24 * 60 * 60_000).toISOString(), now), '1 day ago');
assert.equal(formatLastSeen(new Date(now - 7 * 24 * 60 * 60_000).toISOString(), now), '7 days ago');
assert.equal(formatLastSeen(new Date(now - 60_000).toISOString(), now, 'ur'), '1 منٹ پہلے');
assert.equal(formatLastSeen('invalid-date', now, 'ur'), 'حال ہی میں');
assert.equal(isPresenceOnline(new Date(now - 60_000).toISOString(), now), true);
assert.equal(isPresenceOnline(new Date(now - 91_000).toISOString(), now), false);
assert.equal(isPresenceOnline(new Date(now + 60_000).toISOString(), now), true);
assert.equal(isPresenceOnline(new Date(now + 120_000).toISOString(), now), true);
assert.equal(isPresenceOnline(new Date(now + 121_000).toISOString(), now), false);
assert.equal(isPresenceOnline(null, now), false);

async function verifyHeartbeatHandling() {
  let calls = 0;
  const errors: unknown[] = [];
  const succeeded = await runPresenceHeartbeat(async () => {
    calls += 1;
    return { error: null };
  }, (error) => errors.push(error));
  assert.equal(succeeded, true);
  assert.equal(calls, 1);
  assert.equal(errors.length, 0);

  const rpcError = { code: '42501', message: 'permission denied' };
  const failed = await runPresenceHeartbeat(async () => ({ error: rpcError }), (error) => errors.push(error));
  assert.equal(failed, false);
  assert.equal(errors[0], rpcError);

  const networkError = new Error('network unavailable');
  const rejected = await runPresenceHeartbeat(async () => { throw networkError; }, (error) => errors.push(error));
  assert.equal(rejected, false);
  assert.equal(errors[1], networkError);
}

await verifyHeartbeatHandling();
console.log('online presence and heartbeat tests passed');
