-- A permanently purged Team Work entry is invalid as an earning source.
-- Remove its Contractor payable so it no longer contributes to payable/due totals.
-- Keep any linked cash-payment rows as soft-deleted, detached audit records; the
-- existing payment sync trigger also soft-deletes their derived Worker receipts.

alter table public.contractor_team_worker_payables
  drop constraint contractor_team_worker_payables_work_entry_id_fkey;

alter table public.contractor_team_worker_payables
  add constraint contractor_team_worker_payables_work_entry_id_fkey
  foreign key (work_entry_id)
  references public.worker_team_work_entries(id)
  on delete cascade;

alter table public.contractor_team_worker_payments
  alter column payable_id drop not null;

alter table public.contractor_team_worker_payments
  drop constraint contractor_team_worker_payments_payable_id_fkey;

alter table public.contractor_team_worker_payments
  add constraint contractor_team_worker_payments_payable_id_fkey
  foreign key (payable_id)
  references public.contractor_team_worker_payables(id)
  on delete set null;

create or replace function private.soft_delete_contractor_payments_before_payable_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.contractor_team_worker_payments
  set deleted_at = coalesce(deleted_at, now())
  where payable_id = old.id
    and deleted_at is null;

  return old;
end;
$$;

revoke all on function private.soft_delete_contractor_payments_before_payable_delete()
  from public, anon, authenticated;

drop trigger if exists contractor_team_payable_soft_delete_payments
  on public.contractor_team_worker_payables;

create trigger contractor_team_payable_soft_delete_payments
before delete on public.contractor_team_worker_payables
for each row
execute function private.soft_delete_contractor_payments_before_payable_delete();

comment on column public.contractor_team_worker_payables.work_entry_id is
  'Canonical Team Work earning source. Permanently deleting that source cascades to and removes this payable.';

comment on column public.contractor_team_worker_payments.payable_id is
  'Optional payable link. When the source earning is permanently removed, the payment is soft-deleted and detached while retaining its audit row.';
