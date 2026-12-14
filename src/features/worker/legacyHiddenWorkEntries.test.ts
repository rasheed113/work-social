import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(
  'supabase/migrations/20261214230000_reconcile_legacy_hidden_work_entries.sql',
  'utf8',
);

assert.match(
  migration,
  /set lifecycle_state = 'trashed'[\s\S]*?from public\.work_entry_hidden_for hidden[\s\S]*?wp\.profile_id = hidden\.profile_id/,
  'legacy hidden rows must be reconciled into Trash only for their owning profile',
);
assert.match(
  migration,
  /create policy "Workers can view own trashed work entries"[\s\S]*?lifecycle_state = 'trashed'[\s\S]*?wp\.profile_id = \(select auth\.uid\(\)\)/,
  'owners must be able to see their own trashed entries even when a legacy hide marker exists',
);
assert.doesNotMatch(
  migration.match(/create policy "Workers can view own trashed work entries"[\s\S]*?;/)?.[0] ?? '',
  /work_entry_hidden_for/,
  'Trash visibility must not be blocked by the legacy hidden marker',
);
assert.match(
  migration,
  /delete from public\.work_entry_hidden_for hidden[\s\S]*?hidden\.profile_id = \(select auth\.uid\(\)\)/,
  'restoring an entry must clear its own obsolete hide marker',
);
assert.match(
  migration,
  /and e\.lifecycle_state = 'active'[\s\S]*?and not exists \([\s\S]*?from public\.work_entry_hidden_for hidden/,
  'dashboard personal totals must exclude legacy-hidden active entries',
);
assert.doesNotMatch(
  migration,
  /delete from public\.work_entries/i,
  'the reconciliation migration must never permanently delete Work Entries',
);
assert.doesNotMatch(
  migration,
  /ea7aa054-3576-440f-8755-aa7d5bb760f2|9e005860-cef7-47d3-948e-1cfc422350ff/i,
  'the data reconciliation must not hard-code individual generated row IDs',
);

console.log('Legacy hidden Work Entry Trash regression tests passed.');
