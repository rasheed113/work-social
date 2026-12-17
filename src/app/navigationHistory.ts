import { useEffect, useRef } from 'react';

type OverlayEntry = { token: string; onBack: () => void };
const overlays: OverlayEntry[] = [];
let suppressNextPop = false;

function currentLocation() {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

export function navigate(path: string) {
  const target = new URL(path, window.location.origin);
  const next = `${target.pathname}${target.search}${target.hash}`;
  if (next === currentLocation()) return;
  const currentIndex = Number(window.history.state?.__wsRouteIndex ?? 0);
  window.history.pushState(
    { ...(window.history.state ?? {}), __wsRouteIndex: currentIndex + 1, __wsRouteEntry: true },
    '',
    next,
  );
  window.dispatchEvent(new CustomEvent('work-social:navigation'));
}

export function goBack(fallbackPath: string) {
  const index = Number(window.history.state?.__wsRouteIndex ?? 0);
  if (index > 0) {
    window.history.back();
    return;
  }
  navigate(fallbackPath);
}

/** Called by the app's single popstate listener before it synchronizes the route. */
export function consumeOverlayBack(): boolean {
  if (suppressNextPop) {
    suppressNextPop = false;
    return true;
  }
  const top = overlays.pop();
  if (!top) return false;
  top.onBack();
  return true;
}

function registerOverlay(token: string, onBack: () => void) {
  if (overlays.some(entry => entry.token === token)) return () => undefined;
  overlays.push({ token, onBack });
  window.history.pushState(
    { ...(window.history.state ?? {}), __wsOverlayToken: token },
    '',
    currentLocation(),
  );
  return () => {
    const index = overlays.findIndex(entry => entry.token === token);
    if (index < 0) return;
    const wasTop = index === overlays.length - 1;
    overlays.splice(index, 1);
    if (wasTop && window.history.state?.__wsOverlayToken === token) {
      suppressNextPop = true;
      window.history.back();
    }
  };
}

/** Adds one browser-history layer for a real modal/preview/form, never for transient UI. */
export function useOverlayBack(open: boolean, onBack: () => void) {
  const tokenRef = useRef<string | null>(null);
  const callbackRef = useRef(onBack);
  callbackRef.current = onBack;
  if (!tokenRef.current) tokenRef.current = `overlay-${Math.random().toString(36).slice(2)}`;

  useEffect(() => {
    if (!open) return;
    return registerOverlay(tokenRef.current!, () => callbackRef.current());
  }, [open]);
}
