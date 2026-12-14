import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const overview = readFileSync('src/features/worker/pages/WorkerOverviewPage.tsx', 'utf8');
const navigation = readFileSync('src/features/worker/components/WorkerNavigation.tsx', 'utf8');
const router = readFileSync('src/app/Router.tsx', 'utf8');

assert.equal(
  overview.includes('nav[aria-label="Worker navigation"]{display:none!important}'),
  false,
  'Personal Overview must not hide the Worker bottom navigation',
);
assert.ok(
  navigation.includes("{ path: '/work', label: 'Home', icon: '⌂' }"),
  'Worker navigation Home must route back to the Personal Overview',
);
assert.ok(
  router.includes("route==='work'?<WorkerNavigation/>"),
  'Worker navigation must remain mounted on Worker routes',
);

console.log('Worker Personal Overview navigation regression tests passed.');
