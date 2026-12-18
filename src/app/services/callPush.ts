import { supabase } from '../../lib/supabase/client';

export const CALL_PUSH_VAPID_PUBLIC_KEY = 'BOQVmOlZERK3UNbyn11QFWnA0LW3pVbBe9I45iKAp9WqBsCBCsHsDd3oThVhj9D_9blgjsNGmccx3KNeQRqSqPQ';

export type CallPushStatus = {
  supported: boolean;
  enabled: boolean;
  permission: NotificationPermission | 'unsupported';
  reason: string;
};

function decodeVapidKey(value: string): Uint8Array {
  const padding = '='.repeat((4 - (value.length % 4)) % 4);
  const raw = atob((value + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, character => character.charCodeAt(0));
}

function capability(): CallPushStatus {
  if (typeof window === 'undefined') return { supported: false, enabled: false, permission: 'unsupported', reason: 'Notifications are unavailable.' };
  if (!window.isSecureContext) return { supported: false, enabled: false, permission: typeof Notification === 'undefined' ? 'unsupported' : Notification.permission, reason: 'Incoming call alerts require HTTPS.' };
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || typeof Notification === 'undefined') {
    return { supported: false, enabled: false, permission: 'unsupported', reason: 'This browser does not support background push notifications.' };
  }
  return { supported: true, enabled: false, permission: Notification.permission, reason: '' };
}

async function persistSubscription(profileId: string, subscription: PushSubscription): Promise<void> {
  const value = subscription.toJSON();
  if (!value.endpoint || !value.keys?.p256dh || !value.keys.auth) throw new Error('The push subscription is incomplete.');
  const { error } = await supabase.from('call_push_subscriptions').upsert({
    profile_id: profileId,
    endpoint: value.endpoint,
    p256dh: value.keys.p256dh,
    auth: value.keys.auth,
    expiration_time: value.expirationTime ? new Date(value.expirationTime).toISOString() : null,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'endpoint' });
  if (error) throw error;
}

export async function getCallPushStatus(profileId: string): Promise<CallPushStatus> {
  const state = capability();
  if (!state.supported) return state;
  try {
    const registration = await navigator.serviceWorker.getRegistration('/');
    const subscription = await registration?.pushManager.getSubscription();
    if (!subscription) return state;
    await persistSubscription(profileId, subscription);
    return { ...state, enabled: true, permission: Notification.permission };
  } catch (error) {
    return { ...state, reason: error instanceof Error ? error.message : 'Incoming call alerts could not be checked.' };
  }
}

export async function enableCallPush(profileId: string): Promise<CallPushStatus> {
  const state = capability();
  if (!state.supported) return state;
  if (Notification.permission === 'denied') {
    return { ...state, reason: 'Notifications are blocked for Work Social. Allow them in your browser or installed-app settings, then try again.' };
  }
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return { ...state, permission, reason: permission === 'denied' ? 'Notification permission was denied.' : 'Notification permission was not granted.' };
  try {
    const registration = await navigator.serviceWorker.getRegistration('/') ?? await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
    const existing = await registration.pushManager.getSubscription();
    const subscription = existing ?? await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: decodeVapidKey(CALL_PUSH_VAPID_PUBLIC_KEY) as BufferSource,
    });
    await persistSubscription(profileId, subscription);
    return { ...state, enabled: true, permission, reason: '' };
  } catch (error) {
    return { ...state, permission, reason: error instanceof Error ? error.message : 'Incoming call alerts could not be enabled.' };
  }
}
