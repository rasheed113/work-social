import { useEffect, useId, useRef } from 'react';

type OverlayEntry = { token: string; onBack: () => void | boolean };
type HistoryOverlayEntry = { token: string; active: boolean };

const overlays: OverlayEntry[] = [];
const overlayHistory: HistoryOverlayEntry[] = [];
let suppressNextPop = false;
let cleanupScheduled = false;

function currentLocation() {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

export function navigate(path: string) {
  const target = new URL(path, window.location.origin);
  const next = `${target.pathname}${target.search}${target.hash}`;
  const currentPath = window.location.pathname;
  const isRefreshableCurrentPage = (target.pathname === '/' && currentPath === '/')
    || (target.pathname === '/notifications' && currentPath === '/notifications')
    || (target.pathname === '/marketplace' && (currentPath === '/marketplace' || currentPath.startsWith('/marketplace/')));
  if (isRefreshableCurrentPage) {
    // Re-selecting the active Home, Activity or Marketplace tab is an explicit refresh action.
    // Preserve a one-time marker so the freshly mounted app always starts at the top.
    try { window.sessionStorage.setItem('work-social:reset-scroll-after-refresh', '1'); } catch { /* Reload still works if storage is unavailable. */ }
    window.history.scrollRestoration = 'manual';
    window.location.reload();
    return;
  }
  if (next === currentLocation()) return;
  const routeState = { ...(window.history.state ?? {}) };
  delete routeState.__wsOverlayToken;
  const currentIndex = Number(routeState.__wsRouteIndex ?? 0);
  window.history.pushState(
    { ...routeState, __wsRouteIndex: currentIndex + 1, __wsRouteEntry: true },
    '',
    next,
  );
  window.dispatchEvent(new CustomEvent('work-social:navigation'));
}

export function goBack(fallbackPath: string) {
  if (overlays.length > 0 || window.history.state?.__wsOverlayToken) {
    window.history.back();
    return;
  }
  const index = Number(window.history.state?.__wsRouteIndex ?? 0);
  if (index > 0) {
    window.history.back();
    return;
  }
  const target = new URL(fallbackPath, window.location.origin);
  const next = `${target.pathname}${target.search}${target.hash}`;
  if (next === currentLocation()) return;
  const routeState = { ...(window.history.state ?? {}), __wsRouteIndex: 0, __wsRouteEntry: true };
  delete routeState.__wsOverlayToken;
  window.history.replaceState(routeState, '', next);
  window.dispatchEvent(new CustomEvent('work-social:navigation'));
}

/** Remove closed overlay entries that have become the top of browser history. */
function scheduleOverlayHistoryCleanup() {
  if (cleanupScheduled) return;
  cleanupScheduled = true;
  queueMicrotask(() => {
    cleanupScheduled = false;
    let count = 0;
    while (overlayHistory.length > count && !overlayHistory[overlayHistory.length - 1 - count].active) {
      count += 1;
    }
    if (count > 0 && window.history.state?.__wsOverlayToken === overlayHistory[overlayHistory.length - 1].token) {
      overlayHistory.splice(overlayHistory.length - count, count);
      suppressNextPop = true;
      window.history.go(-count);
    }
  });
}

/** Called by the app's single popstate listener before it synchronizes the route. */
export function consumeOverlayBack(): boolean {
  if (suppressNextPop) {
    suppressNextPop = false;
    return true;
  }

  const historyEntry = overlayHistory[overlayHistory.length - 1];
  if (!historyEntry) return false;

  if (!historyEntry.active) {
    let count = 0;
    while (overlayHistory.length && !overlayHistory[overlayHistory.length - 1].active) {
      overlayHistory.pop();
      count += 1;
    }
    if (count > 0) {
      suppressNextPop = true;
      window.history.go(-count);
    }
    return false;
  }

  overlayHistory.pop();
  const top = overlays[overlays.length - 1];
  if (!top || top.token !== historyEntry.token) {
    if (top) {
      overlayHistory.push({ token: top.token, active: true });
      window.history.pushState(
        { ...(window.history.state ?? {}), __wsOverlayToken: top.token },
        '',
        currentLocation(),
      );
    }
    return true;
  }

  if (top.onBack() === false) {
    overlayHistory.push(historyEntry);
    window.history.pushState(
      { ...(window.history.state ?? {}), __wsOverlayToken: top.token },
      '',
      currentLocation(),
    );
    return true;
  }

  overlays.pop();
  scheduleOverlayHistoryCleanup();
  return true;
}

function registerOverlay(token: string, onBack: () => void | boolean) {
  if (overlays.some(entry => entry.token === token)) return () => undefined;

  overlays.push({ token, onBack });
  overlayHistory.push({ token, active: true });
  window.history.pushState(
    { ...(window.history.state ?? {}), __wsOverlayToken: token },
    '',
    currentLocation(),
  );

  return () => {
    const index = overlays.findIndex(entry => entry.token === token);
    if (index < 0) return;
    overlays.splice(index, 1);

    const historyEntry = overlayHistory.find(entry => entry.token === token);
    if (historyEntry) historyEntry.active = false;
    scheduleOverlayHistoryCleanup();
  };
}

/** Adds one browser-history layer for a real modal/preview/form, never for transient UI. */
export function useOverlayBack(open: boolean, onBack: () => void | boolean) {
  const token = useId();
  const callbackRef = useRef(onBack);
  callbackRef.current = onBack;

  useEffect(() => {
    if (!open) return;
    return registerOverlay(token, () => callbackRef.current());
  }, [open, token]);
}
