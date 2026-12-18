create table if not exists public.call_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  expiration_time timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists call_push_subscriptions_profile_idx
  on public.call_push_subscriptions(profile_id, updated_at desc);

alter table public.call_push_subscriptions enable row level security;

drop policy if exists "users manage own call push subscriptions" on public.call_push_subscriptions;
create policy "users manage own call push subscriptions"
on public.call_push_subscriptions
for all
to authenticated
using (profile_id = (select auth.uid()))
with check (profile_id = (select auth.uid()));

grant select, insert, update, delete on public.call_push_subscriptions to authenticated;
revoke all on public.call_push_subscriptions from anon;

create table if not exists public.call_push_action_tokens (
  token_hash text primary key,
  call_id uuid not null,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  caller_id uuid not null references public.profiles(id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists call_push_action_tokens_expiry_idx
  on public.call_push_action_tokens(expires_at)
  where used_at is null;

alter table public.call_push_action_tokens enable row level security;
revoke all on public.call_push_action_tokens from public, anon, authenticated;
grant all on public.call_push_action_tokens to service_role;

create or replace function public.consume_call_push_decline(p_token_hash text)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_token public.call_push_action_tokens%rowtype;
  v_session public.call_sessions%rowtype;
begin
  select * into v_token
  from public.call_push_action_tokens
  where token_hash = p_token_hash
  for update;

  if not found or v_token.used_at is not null or v_token.expires_at <= now() then
    return jsonb_build_object('ok', false, 'reason', 'expired_or_used');
  end if;

  select * into v_session
  from public.call_sessions
  where call_id = v_token.call_id
  for update;

  if not found
     or v_session.status <> 'ringing'
     or v_session.recipient_id <> v_token.recipient_id
     or v_session.caller_id <> v_token.caller_id then
    return jsonb_build_object('ok', false, 'reason', 'call_not_ringing');
  end if;

  update public.call_push_action_tokens
  set used_at = now()
  where token_hash = p_token_hash and used_at is null;

  insert into public.call_signals (
    call_id, conversation_id, sender_id, recipient_id, kind, signal_type
  ) values (
    v_session.call_id, v_session.conversation_id, v_session.recipient_id,
    v_session.caller_id, v_session.kind, 'reject'
  );

  update public.call_sessions
  set status = 'rejected', ended_at = now()
  where id = v_session.id;

  return jsonb_build_object('ok', true, 'call_id', v_session.call_id);
end;
$$;

revoke all on function public.consume_call_push_decline(text) from public, anon, authenticated;
grant execute on function public.consume_call_push_decline(text) to service_role;
