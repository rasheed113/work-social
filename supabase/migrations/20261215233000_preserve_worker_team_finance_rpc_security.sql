-- Preserve the existing privilege boundary of the Worker Team Finance summary RPC.
-- The function previously ran SECURITY DEFINER; the finance-ledger replacement must retain it.
alter function public.get_worker_team_finance_summary(bigint) security definer;
alter function public.get_worker_team_finance_summary(bigint) set search_path = '';
revoke all on function public.get_worker_team_finance_summary(bigint) from public, anon;
grant execute on function public.get_worker_team_finance_summary(bigint) to authenticated;
