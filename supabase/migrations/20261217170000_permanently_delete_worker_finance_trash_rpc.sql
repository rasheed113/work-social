-- Allow permanent removal only through a narrowly scoped owner-checked RPC.
-- Direct table DELETE remains revoked for anon and authenticated.
CREATE OR REPLACE FUNCTION public.permanently_delete_worker_finance_trash(p_record_id uuid DEFAULT NULL)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_deleted_count integer := 0;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to permanently remove Finance Trash.';
  END IF;

  DELETE FROM public.worker_finance_received AS finance
  USING public.worker_profiles AS worker
  WHERE finance.worker_profile_id = worker.id
    AND worker.profile_id = (SELECT auth.uid())
    AND finance.source_payment_id IS NULL
    AND finance.deleted_at IS NOT NULL
    AND (p_record_id IS NULL OR finance.id = p_record_id);

  GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
  RETURN v_deleted_count;
END;
$function$;

REVOKE ALL ON FUNCTION public.permanently_delete_worker_finance_trash(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.permanently_delete_worker_finance_trash(uuid) TO authenticated;
