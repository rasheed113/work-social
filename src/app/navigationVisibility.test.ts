import assert from 'node:assert/strict';
import test from 'node:test';
import { shouldShowWorkerNavigation } from './navigationVisibility';

test('Personal Diary hides the Work House footer navigation', () => {
  assert.equal(shouldShowWorkerNavigation('/work/diary'), false);
});

test('other Work House routes retain their footer navigation', () => {
  for (const pathname of ['/work', '/work/dashboard', '/work/finance', '/work/settings', '/work/history']) {
    assert.equal(shouldShowWorkerNavigation(pathname), true, pathname);
  }
});
