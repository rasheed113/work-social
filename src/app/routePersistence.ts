export interface RouteRestoreContext {
  pathname: string;
  search: string;
  hash: string;
  navigationType?: string;
}

/**
 * Saved-route restoration is for a fresh app launch from its start URL only.
 * A browser refresh of "/" is an intentional request for Social Home and must
 * never be replaced by a stale route saved by an earlier workspace visit.
 */
export function shouldRestoreLastVisitedRoute(context: RouteRestoreContext): boolean {
  if (context.pathname !== '/' || context.search || context.hash) return false;
  if (context.navigationType && context.navigationType !== 'navigate') return false;
  return true;
}
