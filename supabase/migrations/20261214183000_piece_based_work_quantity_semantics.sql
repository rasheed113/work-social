-- Work Monitor quantity is a piece count, not elapsed time.
-- The existing total calculation remains quantity * rate (pieces * rate per piece).
comment on column public.worker_team_work_entries.quantity is
  'Number of pieces produced for this work entry; not hours.';
comment on column public.worker_team_work_entries.rate is
  'Currency earned per piece. Work total is quantity (pieces) multiplied by rate per piece.';
