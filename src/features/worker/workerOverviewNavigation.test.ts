import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const overview = readFileSync('src/features/worker/pages/WorkerOverviewPage.tsx', 'utf8');
const navigation = readFileSync('src/features/worker/components/WorkerNavigation.tsx', 'utf8');
const router = readFileSync('src/app/Router.tsx', 'utf8');

assert.doesNotMatch(
  overview,
  /nav\\[aria-label=["']Worker navigation["']\\]\\s*\\{\\s*display:\\s*none/i,
  'Personal Overview must not hide the Worker bottom navigation',
);
assert.match(
  navigation,
  /path:\\s*'\\/work',\\s*label:\\s*'Home'/,
  'Worker navigation Home must route back to the Personal Overview',
);
assert.match(
  router,
  /route==='work'\\s*\\?\\s*<WorkerNavigation\\/>/,
  'Worker navigation must remain mounted on Worker routes',
);

console.log('Worker Personal Overview navigation regression tests passed.');
