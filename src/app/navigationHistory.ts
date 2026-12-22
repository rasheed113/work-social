import { useEffect, useId, useRef } from 'react';

type OverlayEntry = { token: string; onBack: () => void | boolean };
type HistoryOverlayEntry = { token: string; active: boolean };

const overlays: OverlayEntry[] = [];
const overlayHistory: HistoryOverlayEntry[] = [];
let suppressNextPop = false;
let cleanupScheduled = false;
let lastCommittedLocation = `${window.location.pathname}${window.location.search}${window.location.hash}`;
let lastCommittedState: Record<string, unknown> = { ...(window.history.state ?? {}) };
let keyboardVisibleRecently = false;
let keyboardHideTimer: number | undefined;

function currentLocation() {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

export function rememberCurrentHistoryEntry() {
  lastCommittedLocation = currentLocation();
  lastCommittedState = { ...(window.history.state ?? {}) };
}

function isEditableElement(element: Element | null): element is HTMLElement {
  if (!(element instanceof HTMLElement)) return false;
  if (element.isContentEditable) return true;
  if (element instanceof HTMLTextAreaElement) return !element.disabled && !element.readOnly;
  if (!(element instanceof HTMLInputElement)) return false;
  return !element.disabled && !element.readOnly
    && !['button', 'checkbox', 'color', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit'].includes(element.type);
}

function isVirtualKeyboardVisible() {
  const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
  const layoutGap = window.innerHeight - viewportHeight;
  const screenGap = window.screen.height - viewportHeight;
  return isEditableElement(document.activeElement) && (layoutGap > 100 || screenGap > 170);
}

/** Tracks the short interval in which Android dismisses the IME before dispatching popstate. */
export function watchKeyboardVisibility() {
  const update = () => {
    if (isVirtualKeyboardVisible()) {
      keyboardVisibleRecently = true;
      if (keyboardHideTimer !== undefined) window.clearTimeout(keyboardHideTimer);
      keyboardHideTimer = undefined;
      return;
    }
    if (keyboardVisibleRecently) {
      if (keyboardHideTimer !== undefined) window.clearTimeout(keyboardHideTimer);
      keyboardHideTimer = window.setTimeout(() => {
        keyboardVisibleRecently = false;
        keyboardHideTimer = undefined;
      }, 350);
    }
  };
  window.visualViewport?.addEventListener('resize', update);
  window.addEventListener('resize', update);
  document.addEventListener('focusin', update, true);
  document.addEventListener('focusout', update, true);
  update();
  return () => {
    window.visualViewport?.removeEventListener('resize', update);
    window.removeEventListener('resize', update);
    document.removeEventListener('focusin', update, true);
    document.removeEventListener('focusout', update, true);
    if (keyboardHideTimer !== undefined) window.clearTimeout(keyboardHideTimer);
    keyboardHideTimer = undefined;
    keyboardVisibleRecently = false;
  };
}

/** Consume the first Android/browser Back press while the software keyboard is open. */
export function consumeKeyboardBack(): boolean {
  if (!keyboardVisibleRecently && !isVirtualKeyboardVisible()) return false;
  if (keyboardHideTimer !== undefined) window.clearTimeout(keyboardHideTimer);
  keyboardHideTimer = undefined;
  keyboardVisibleRecently = false;

  // popstate has already moved one entry back. Restore the exact page/overlay entry
  // so the next Back press can continue through the normal app navigation stack.
  window.history.pushState(lastCommittedState, '', lastCommittedLocation);
  if (isEditableElement(document.activeElement)) document.activeElement.blur();
  return true;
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
  const nextState = { ...routeState, __wsRouteIndex: currentIndex + 1, __wsRouteEntry: true };
  window.history.pushState(nextState, '', next);
  lastCommittedLocation = next;
  lastCommittedState = { ...nextState };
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
  lastCommittedLocation = next;
  lastCommittedState = { ...routeState };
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
      // This popstate landed on a stale overlay entry left behind when its
      // owning route unmounted. Skip that entry, then let the next popstate
      // synchronize the actual underlying route.
      window.history.go(-count);
      return true;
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
  const overlayState = { ...(window.history.state ?? {}), __wsOverlayToken: token };
  window.history.pushState(overlayState, '', currentLocation());
  rememberCurrentHistoryEntry();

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
