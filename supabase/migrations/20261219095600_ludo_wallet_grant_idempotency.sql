create unique index if not exists ludo_wallet_single_welcome_grant_idx
  on public.ludo_game_wallet_transactions(user_id)
  where transaction_type = 'welcome_grant';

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

  insert into public.ludo_game_wallet_transactions
    (user_id, transaction_type, amount, balance_after, description)
  values
    (v_user_id, 'welcome_grant', 1000000, v_balance, 'Initial virtual Ludo game coins')
  on conflict (user_id) where transaction_type = 'welcome_grant' do nothing;

  return query select v_balance;
end;
$$;

revoke all on function public.get_ludo_game_wallet() from public, anon;
grant execute on function public.get_ludo_game_wallet() to authenticated;
