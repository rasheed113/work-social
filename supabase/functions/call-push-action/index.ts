import { createClient } from 'npm:@supabase/supabase-js@2';

const supabaseUrl = Deno.env.get('SUPABASE_URL');
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
if (!supabaseUrl || !serviceKey) throw new Error('Supabase server configuration is unavailable.');

const admin = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const corsHeaders = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type, apikey',
  'access-control-allow-methods': 'POST, OPTIONS',
  'content-type': 'application/json',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);

  let body: { token?: string };
  try { body = await req.json(); } catch { return json({ error: 'Invalid request.' }, 400); }
  if (!body.token || body.token.length < 32 || body.token.length > 256) {
    return json({ error: 'Invalid notification action token.' }, 400);
  }

  const { data, error } = await admin.rpc('consume_call_push_decline', {
    p_token_hash: await sha256Hex(body.token),
  });
  if (error) return json({ error: 'The call could not be declined.' }, 500);
  if (!data?.ok) return json({ ok: false, reason: data?.reason || 'action_unavailable' }, 409);
  return json({ ok: true });
});
