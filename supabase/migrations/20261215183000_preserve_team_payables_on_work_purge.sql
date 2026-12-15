-- Preserve Contractor -> Worker finance history when a worker Team Work row is permanently purged.
-- A payable is an accounting record, not a disposable child of the Work entry.
-- Detach its optional source reference while retaining payable and payment rows.
alter table public.contractor_team_worker_payables
  alter column work_entry_id drop not null;

alter table public.contractor_team_worker_payables
  drop constraint contractor_team_worker_payables_work_entry_id_fkey;

alter table public.contractor_team_worker_payables
  add constraint contractor_team_worker_payables_work_entry_id_fkey
  foreign key (work_entry_id)
  references public.worker_team_work_entries(id)
  on delete set null;

comment on column public.contractor_team_worker_payables.work_entry_id is
  'Optional link to the canonical Team Work entry. The payable and linked payment history remain as immutable financial records when the source work entry is permanently removed.';
