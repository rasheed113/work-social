import { createClient } from 'npm:@supabase/supabase-js@2';
import { SignJWT, importPKCS8 } from 'npm:jose@6.1.0';
import webpush from 'npm:web-push@3.6.7';

const supabaseUrl = Deno.env.get('SUPABASE_URL');
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const firebaseServiceAccountRaw = Deno.env.get('FIREBASE_SERVICE_ACCOUNT_JSON');
const VAPID_PUBLIC_KEY = 'BOQVmOlZERK3UNbyn11QFWnA0LW3pVbBe9I45iKAp9WqBsCBCsHsDd3oThVhj9D_9blgjsNGmccx3KNeQRqSqPQ';

if (!supabaseUrl || !serviceKey) throw new Error('Supabase server configuration is unavailable.');

const admin = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const corsHeaders = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type, x-supabase-api-version',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-max-age': '86400',
  'content-type': 'application/json',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

type ServiceAccount = { project_id: string; client_email: string; private_key: string };
type CallRow = {
  id: string;
  call_id: string;
  conversation_id: string;
  sender_id: string;
  recipient_id: string;
  kind: 'audio' | 'video';
  signal_type: string;
};

function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

async function getAccessToken(account: ServiceAccount): Promise<string> {
  const privateKey = await importPKCS8(account.private_key, 'RS256');
  const now = Math.floor(Date.now() / 1000);
  const assertion = await new SignJWT({
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
  })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(account.client_email)
    .setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(privateKey);

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!response.ok) throw new Error(`Google OAuth token exchange failed (${response.status}).`);
  const data = await response.json() as { access_token?: string };
  if (!data.access_token) throw new Error('Google OAuth response did not contain an access token.');
  return data.access_token;
}

Deno.serve(async (req) => {
  // Browser function invocations are preflighted before the authenticated POST.
  if (req.method === 'OPTIONS') return new Response('ok', { status: 204, headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);

  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) return json({ error: 'Unauthorized.' }, 401);
  const token = authHeader.slice('Bearer '.length);
  const { data: authData, error: authError } = await admin.auth.getUser(token);
  if (authError || !authData.user) return json({ error: 'Unauthorized.' }, 401);

  let body: { call_id?: string };
  try { body = await req.json(); } catch { return json({ error: 'Invalid JSON body.' }, 400); }
  if (!body.call_id) return json({ error: 'call_id is required.' }, 400);

  const { data: offer, error: offerError } = await admin
    .from('call_signals')
    .select('id,call_id,conversation_id,sender_id,recipient_id,kind,signal_type')
    .eq('call_id', body.call_id)
    .eq('signal_type', 'offer')
    .eq('sender_id', authData.user.id)
    .maybeSingle<CallRow>();
  if (offerError) return json({ error: offerError.message }, 500);
  if (!offer) return json({ error: 'Authorized call offer was not found.' }, 404);

  const { data: membership } = await admin
    .from('conversation_members')
    .select('profile_id')
    .eq('conversation_id', offer.conversation_id)
    .eq('profile_id', authData.user.id)
    .maybeSingle();
  if (!membership) return json({ error: 'Caller is not a conversation member.' }, 403);

  const { data: session, error: sessionError } = await admin
    .from('call_sessions')
    .select('status')
    .eq('call_id', offer.call_id)
    .maybeSingle();
  if (sessionError) return json({ error: sessionError.message }, 500);
  if (!session || session.status !== 'ringing') return json({ ok: true, skipped: 'call_not_ringing' });

  const { data: caller } = await admin
    .from('profiles')
    .select('display_name,username,avatar_url')
    .eq('id', offer.sender_id)
    .maybeSingle();
  const callerName = caller?.display_name?.trim() || caller?.username?.trim() || 'Someone';
  const title = `Incoming ${offer.kind === 'video' ? 'video' : 'voice'} call`;
  const answerUrl = `/inbox?conversation=${encodeURIComponent(offer.conversation_id)}`;

  let webPushDelivered = 0;
  let webPushFailed = 0;
  const runtimeResult = await admin.rpc('get_worker_diary_runtime_secrets');
  const runtime = runtimeResult.data as Record<string, string> | null;
  const vapidPrivateKey = runtime?.worker_diary_vapid_private_key;
  const vapidSubject = runtime?.worker_diary_vapid_subject;

  if (vapidPrivateKey && vapidSubject) {
    webpush.setVapidDetails(vapidSubject, VAPID_PUBLIC_KEY, vapidPrivateKey);
    const { data: subscriptions, error: subscriptionsError } = await admin
      .from('call_push_subscriptions')
      .select('id,endpoint,p256dh,auth')
      .eq('profile_id', offer.recipient_id);
    if (subscriptionsError) return json({ error: subscriptionsError.message }, 500);

    if (subscriptions?.length) {
      const declineToken = randomToken();
      const tokenHash = await sha256Hex(declineToken);
      const { error: tokenInsertError } = await admin.from('call_push_action_tokens').insert({
        token_hash: tokenHash,
        call_id: offer.call_id,
        recipient_id: offer.recipient_id,
        caller_id: offer.sender_id,
        expires_at: new Date(Date.now() + 90_000).toISOString(),
      });
      if (tokenInsertError) return json({ error: 'Secure notification action could not be prepared.' }, 500);

      const payload = JSON.stringify({
        type: 'incoming_call',
        title,
        body: `${callerName} is calling you`,
        callerName,
        icon: caller?.avatar_url || '/favicon.ico',
        badge: '/favicon.ico',
        tag: `incoming-call-${offer.call_id}`,
        callId: offer.call_id,
        conversationId: offer.conversation_id,
        answerUrl,
        declineToken,
        actionUrl: `${supabaseUrl}/functions/v1/call-push-action`,
        actionApiKey: Deno.env.get('SUPABASE_ANON_KEY') || '',
        callerId: offer.sender_id,
        kind: offer.kind,
      });

      for (const subscription of subscriptions) {
        try {
          await webpush.sendNotification({
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          }, payload, {
            TTL: 50,
            urgency: 'high',
            topic: offer.call_id.replace(/-/g, '').slice(0, 32),
          });
          webPushDelivered += 1;
        } catch (error) {
          webPushFailed += 1;
          const statusCode = (error as { statusCode?: number }).statusCode;
          if (statusCode === 404 || statusCode === 410) {
            await admin.from('call_push_subscriptions').delete().eq('id', subscription.id);
          }
        }
      }
    }
  }

  let fcmDelivered = 0;
  let fcmFailed = 0;
  if (firebaseServiceAccountRaw) {
    const { data: devices, error: deviceError } = await admin
      .from('device_push_tokens')
      .select('id,token')
      .eq('profile_id', offer.recipient_id)
      .eq('provider', 'fcm')
      .eq('platform', 'android')
      .is('revoked_at', null);
    if (deviceError) return json({ error: deviceError.message }, 500);

    if (devices?.length) {
      let account: ServiceAccount;
      try { account = JSON.parse(firebaseServiceAccountRaw) as ServiceAccount; }
      catch { return json({ error: 'FCM service account configuration is invalid.' }, 503); }
      if (!account.project_id || !account.client_email || !account.private_key) {
        return json({ error: 'FCM service account configuration is incomplete.' }, 503);
      }
      const accessToken = await getAccessToken(account);
      for (const device of devices) {
        const response = await fetch(`https://fcm.googleapis.com/v1/projects/${encodeURIComponent(account.project_id)}/messages:send`, {
          method: 'POST',
          headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' },
          body: JSON.stringify({
            message: {
              token: device.token,
              data: {
                type: 'incoming_call',
                call_id: offer.call_id,
                conversation_id: offer.conversation_id,
                caller_id: offer.sender_id,
                caller_name: callerName,
                caller_avatar: caller?.avatar_url || '',
                kind: offer.kind,
              },
              android: { priority: 'high', ttl: '50s' },
            },
          }),
        });
        if (response.ok) fcmDelivered += 1;
        else {
          fcmFailed += 1;
          const responseText = await response.text();
          if (response.status === 404 || response.status === 410 || responseText.includes('UNREGISTERED')) {
            await admin.from('device_push_tokens').update({
              revoked_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            }).eq('id', device.id);
          }
        }
      }
    }
  }

  return json({
    ok: webPushFailed === 0 && fcmFailed === 0,
    webPushDelivered,
    webPushFailed,
    fcmDelivered,
    fcmFailed,
    skipped: webPushDelivered + fcmDelivered === 0 ? 'no_registered_push_device' : null,
  });
});
