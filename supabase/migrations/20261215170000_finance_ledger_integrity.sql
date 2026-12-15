-- Overall Finance integrity: keep personal ledgers isolated, keep team payables synced,
-- and make multi-payable payments atomic. Existing ledger rows are preserved.
create index if not exists worker_finance_received_personal_active_idx
  on public.worker_finance_received(worker_profile_id, received_at desc, id desc)
  where deleted_at is null and source_payment_id is null;

-- Team work edits must update the payable created for that exact work entry.
-- Payment allocations are recalculated in chronological order; their linked
-- worker_finance_received rows are synchronized by the existing payment trigger.
create or replace function private.sync_contractor_team_payable_after_work_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payable_id uuid;
begin
  if new.quantity is not distinct from old.quantity
     and new.rate is not distinct from old.rate then
    return new;
  end if;

  update public.contractor_team_worker_payables
     set quantity = new.quantity,
         worker_rate = new.rate,
         payable_amount = new.total
   where work_entry_id = new.id
   returning id into v_payable_id;

  if v_payable_id is not null then
    perform private.recalculate_contractor_team_payable(v_payable_id);
  end if;

  return new;
end;
$$;

revoke all on function private.sync_contractor_team_payable_after_work_update() from public, anon, authenticated;
drop trigger if exists contractor_team_worker_payable_after_work_update on public.worker_team_work_entries;
create trigger contractor_team_worker_payable_after_work_update
after update of quantity, rate on public.worker_team_work_entries
for each row execute function private.sync_contractor_team_payable_after_work_update();

-- One database transaction for a payment distributed across several payables.
-- If any selected payable is invalid or any insert fails, the whole operation rolls back.
create or replace function public.record_contractor_team_worker_payment_batch_by_team_id(
  p_team_id bigint,
  p_worker_profile_id uuid,
  p_payable_ids uuid[],
  p_amount numeric,
  p_paid_at timestamptz default now(),
  p_note text default null
)
returns uuid[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_team_number bigint;
  v_payable_id uuid;
  v_remaining numeric(24,4);
  v_left numeric(24,4);
  v_chunk numeric(24,4);
  v_payment_id uuid;
  v_ids uuid[] := array[]::uuid[];
  v_index integer := 0;
  v_count integer;
  v_payable_worker uuid;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Payment amount must be greater than zero';
  end if;
  if p_payable_ids is null or cardinality(p_payable_ids) = 0 then
    raise exception 'Select at least one payable';
  end if;

  select c.team_number into v_team_number
  from public.get_contractor_team_finance_context(p_team_id) c;
  if v_team_number is null then
    raise exception 'Team not found or access denied';
  end if;

  v_count := cardinality(p_payable_ids);
  v_left := p_amount;

  foreach v_payable_id in array p_payable_ids loop
    v_index := v_index + 1;

    select py.worker_profile_id into v_payable_worker
    from public.contractor_team_worker_payables py
    join public.contractor_teams t on t.id = py.team_id
    where py.id = v_payable_id
      and py.team_id = p_team_id
      and t.leader_profile_id = (select auth.uid())
    for update of py;

    if v_payable_worker is null or v_payable_worker <> p_worker_profile_id then
      raise exception 'Selected payable does not belong to this worker and team';
    end if;

    select greatest(py.payable_amount - coalesce(sum(pm.payable_applied_amount), 0), 0)::numeric(24,4)
      into v_remaining
    from public.contractor_team_worker_payables py
    left join public.contractor_team_worker_payments pm
      on pm.payable_id = py.id and pm.deleted_at is null
    where py.id = v_payable_id
    group by py.id, py.payable_amount;

    if v_index = v_count then
      v_chunk := v_left; -- Any excess becomes an advance on the final selected payable.
    else
      v_chunk := least(v_left, v_remaining);
    end if;

    if v_chunk > 0 then
      v_payment_id := public.record_contractor_team_worker_payment(
        v_team_number, v_payable_id, v_chunk, p_paid_at, p_note
      );
      v_ids := array_append(v_ids, v_payment_id);
      v_left := v_left - v_chunk;
    end if;
  end loop;

  if v_left > 0 then
    raise exception 'Unable to allocate the complete payment';
  end if;

  return v_ids;
end;
$$;

revoke all on function public.record_contractor_team_worker_payment_batch_by_team_id(bigint,uuid,uuid[],numeric,timestamptz,text) from public, anon;
grant execute on function public.record_contractor_team_worker_payment_batch_by_team_id(bigint,uuid,uuid[],numeric,timestamptz,text) to authenticated;
