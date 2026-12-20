import assert from 'node:assert/strict';
import test from 'node:test';
import { shouldRestoreLastVisitedRoute } from './routePersistence';

test('a fresh app launch at root may restore the last visited supported page', () => {
  assert.equal(shouldRestoreLastVisitedRoute({
    pathname: '/', search: '', hash: '', navigationType: 'navigate',
  }), true);
});

test('refreshing Social Home at root never restores a stale workspace route', () => {
  assert.equal(shouldRestoreLastVisitedRoute({
    pathname: '/', search: '', hash: '', navigationType: 'reload',
  }), false);
});

test('browser back/forward at root does not override the selected history entry', () => {
  assert.equal(shouldRestoreLastVisitedRoute({
    pathname: '/', search: '', hash: '', navigationType: 'back_forward',
  }), false);
});

test('explicit deep links always take priority over saved routes', () => {
  for (const pathname of ['/pages', '/friends', '/marketplace', '/notifications', '/work', '/expense-manager']) {
    assert.equal(shouldRestoreLastVisitedRoute({
      pathname, search: '', hash: '', navigationType: 'navigate',
    }), false, pathname);
  }
});

test('query and hash routes are not replaced by a saved route', () => {
  assert.equal(shouldRestoreLastVisitedRoute({
    pathname: '/', search: '?post=123', hash: '', navigationType: 'navigate',
  }), false);
  assert.equal(shouldRestoreLastVisitedRoute({
    pathname: '/', search: '', hash: '#feed', navigationType: 'navigate',
  }), false);
});
