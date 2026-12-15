-- Reconcile legacy rows where the Worker had already trashed the entry and
-- the Contractor had subsequently permanently removed it before the second key existed.
-- This is a logical tombstone only: retain the canonical row and all payment/audit records.
update public.worker_team_work_entries
   set worker_permanently_deleted_at = contractor_permanently_deleted_at
 where contractor_permanently_deleted_at is not null
   and lifecycle_state = 'trashed'
   and worker_permanently_deleted_at is null;
