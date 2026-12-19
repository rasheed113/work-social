-- Ludo uses a closed-loop virtual game currency. It has no cash value and is
-- intentionally isolated from Work Social's work and finance ledgers.
create table if not exists public.ludo_game_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  coin_balance bigint not null default 1000000 check (coin_balance >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ludo_game_wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  transaction_type text not null check (transaction_type in ('welcome_grant','entry_fee','match_reward','refund','admin_adjustment')),
  amount bigint not null check (amount > 0),
  balance_after bigint not null check (balance_after >= 0),
  reference_id uuid,
  description text not null,
  created_at timestamptz not null default now()
);

create index if not exists ludo_game_wallet_transactions_user_created_idx
  on public.ludo_game_wallet_transactions(user_id, created_at desc);

alter table public.ludo_game_wallets enable row level security;
alter table public.ludo_game_wallet_transactions enable row level security;

create policy "Users can read their own Ludo wallet"
  on public.ludo_game_wallets for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can read their own Ludo wallet transactions"
  on public.ludo_game_wallet_transactions for select to authenticated
  using ((select auth.uid()) = user_id);

revoke insert, update, delete on public.ludo_game_wallets from anon, authenticated;
revoke insert, update, delete on public.ludo_game_wallet_transactions from anon, authenticated;
grant select on public.ludo_game_wallets to authenticated;
grant select on public.ludo_game_wallet_transactions to authenticated;

create or replace function public.get_ludo_game_wallet()
returns table (coin_balance bigint)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_balance bigint;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  insert into public.ludo_game_wallets (user_id, coin_balance)
  values (v_user_id, 1000000)
  on conflict (user_id) do nothing;

  select w.coin_balance into v_balance
  from public.ludo_game_wallets as w
  where w.user_id = v_user_id;

  if not exists (
    select 1 from public.ludo_game_wallet_transactions as t
    where t.user_id = v_user_id and t.transaction_type = 'welcome_grant'
  ) then
    insert into public.ludo_game_wallet_transactions
      (user_id, transaction_type, amount, balance_after, description)
    values
      (v_user_id, 'welcome_grant', 1000000, v_balance, 'Initial virtual Ludo game coins');
  end if;

  return query select v_balance;
end;
$$;

revoke all on function public.get_ludo_game_wallet() from public, anon;
grant execute on function public.get_ludo_game_wallet() to authenticated;
