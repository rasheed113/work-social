-- Atomic Work Monitor + Weekly Payable + optional Paid Cash + Personal Diary bundle.
-- Existing tables and the payable/payment triggers remain the source of truth.

create or replace function public.commit_ai_work_bundle(p_pending_action_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := (select auth.uid());
  v_action public.ai_pending_actions%rowtype;
  v_args jsonb;
  v_work jsonb;
  v_payment jsonb;
  v_team_id bigint;
  v_team_number bigint;
  v_worker_profile_id uuid;
  v_worker_user_id uuid;
  v_diary_worker_profile_id uuid;
  v_worker_name text;
  v_item_name text;
  v_quantity numeric;
  v_rate numeric;
  v_work_total numeric := 0;
  v_occurred_at timestamptz;
  v_work_entry_id uuid;
  v_payable_id uuid;
  v_payable record;
  v_paid numeric;
  v_due numeric;
  v_payment_amount numeric := 0;
  v_remaining numeric := 0;
  v_apply numeric := 0;
  v_paid_at timestamptz;
  v_payment_id uuid;
  v_payment_ids uuid[] := array[]::uuid[];
  v_cash_account_id uuid;
  v_expense_category_id uuid;
  v_expense_transaction_id uuid;
  v_diary_note text;
  v_diary_entry_id uuid;
  v_payment_note text;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select *
    into v_action
  from public.ai_pending_actions
  where id = p_pending_action_id
    and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Pending Work Social AI action not found';
  end if;
  if v_action.tool_name <> 'create_ai_work_bundle' then
    raise exception 'Pending action is not a Work Bundle';
  end if;
  if v_action.status <> 'pending' then
    raise exception 'Work Bundle is already %', v_action.status;
  end if;
  if v_action.expires_at <= now() then
    update public.ai_pending_actions
       set status = 'expired'
     where id = p_pending_action_id
       and user_id = v_user_id;
    raise exception 'Work Bundle confirmation expired';
  end if;

  v_args := v_action.arguments;
  v_team_id := nullif(v_args->>'team_id', '')::bigint;
  v_worker_profile_id := nullif(v_args->>'worker_profile_id', '')::uuid;
  v_diary_worker_profile_id := nullif(v_args->>'diary_worker_profile_id', '')::uuid;
  v_work := v_args->'work_entry';
  v_payment := v_args->'payment';
  v_diary_note := nullif(btrim(v_args->>'diary_note'), '');

  if v_team_id is null or v_worker_profile_id is null or v_diary_worker_profile_id is null then
    raise exception 'Team, worker and diary identity are required';
  end if;
  if v_diary_note is null or char_length(v_diary_note) > 20000 then
    raise exception 'A valid Diary note is required';
  end if;
  if (v_work is null or v_work = 'null'::jsonb)
     and (v_payment is null or v_payment = 'null'::jsonb) then
    raise exception 'A Work Entry or Payment is required';
  end if;

  select t.team_number
    into v_team_number
  from public.contractor_teams t
  where t.id = v_team_id
    and t.leader_profile_id = v_user_id;

  if v_team_number is null then
    raise exception 'Team not found or current user is not its contractor';
  end if;

  select wp.profile_id
    into v_worker_user_id
  from public.worker_profiles wp
  where wp.id = v_worker_profile_id;

  if v_worker_user_id is null or not exists (
    select 1
    from public.contractor_team_members tm
    where tm.team_id = v_team_id
      and tm.profile_id = v_worker_user_id
  ) then
    raise exception 'Selected worker is not an active member of this Team';
  end if;

  if not exists (
    select 1
    from public.worker_profiles own_wp
    where own_wp.id = v_diary_worker_profile_id
      and own_wp.profile_id = v_user_id
  ) then
    raise exception 'Personal Diary identity does not belong to the current user';
  end if;

  select coalesce(nullif(btrim(p.display_name), ''), p.username)
    into v_worker_name
  from public.profiles p
  where p.id = v_worker_user_id;

  -- 1) Work Monitor: insert only the work row. The existing AFTER INSERT trigger
  -- creates exactly one Weekly Payment payable; this function never inserts payable rows.
  if v_work is not null and v_work <> 'null'::jsonb then
    v_item_name := nullif(btrim(v_work->>'item_name'), '');
    v_quantity := nullif(v_work->>'quantity', '')::numeric;
    v_rate := nullif(v_work->>'rate', '')::numeric;
    v_occurred_at := coalesce(nullif(v_work->>'occurred_at_iso', '')::timestamptz, now());

    if v_item_name is null or char_length(v_item_name) > 200 then
      raise exception 'A valid Work item name is required';
    end if;
    if v_quantity is null or v_quantity <= 0 or v_rate is null or v_rate < 0 then
      raise exception 'Work quantity must be positive and rate cannot be negative';
    end if;

    insert into public.worker_team_work_entries (
      team_id, worker_profile_id, item_name, quantity, rate, special_note, occurred_at
    )
    values (
      v_team_id,
      v_worker_profile_id,
      v_item_name,
      v_quantity,
      v_rate,
      nullif(btrim(v_work->>'special_note'), ''),
      v_occurred_at
    )
    returning id, total into v_work_entry_id, v_work_total;

    select py.id
      into v_payable_id
    from public.contractor_team_worker_payables py
    where py.work_entry_id = v_work_entry_id;

    if v_payable_id is null then
      raise exception 'Weekly Payable trigger did not create the payable row';
    end if;
  end if;

  -- 2) Payment is separate from earned work. Cash changes only when payment exists.
  if v_payment is not null and v_payment <> 'null'::jsonb then
    v_payment_amount := nullif(v_payment->>'amount', '')::numeric;
    v_paid_at := coalesce(nullif(v_payment->>'paid_at_iso', '')::timestamptz, now());
    v_cash_account_id := nullif(v_payment->>'cash_account_id', '')::uuid;
    v_expense_category_id := nullif(v_payment->>'expense_category_id', '')::uuid;
    v_payment_note := nullif(btrim(v_payment->>'note'), '');

    if v_payment_amount is null or v_payment_amount <= 0 then
      raise exception 'Paid amount must be greater than zero';
    end if;
    if v_cash_account_id is null or v_expense_category_id is null then
      raise exception 'A Cash account and Expense category are required for a paid action';
    end if;
    if not exists (
      select 1 from public.expense_accounts a
      where a.id = v_cash_account_id
        and a.user_id = v_user_id
        and a.type = 'cash'
    ) then
      raise exception 'Selected Cash account was not found';
    end if;
    if not exists (
      select 1 from public.expense_categories c
      where c.id = v_expense_category_id
        and c.user_id = v_user_id
        and c.type = 'expense'
        and c.is_archived = false
    ) then
      raise exception 'Selected Expense category was not found or is archived';
    end if;

    v_remaining := v_payment_amount;

    -- When work is part of this bundle, settle its newly created payable first;
    -- payment-only actions settle the oldest outstanding payables first.
    -- The existing payment RPC handles applied-vs-advance amounts and its own sync trigger.
    for v_payable in
      select py.id, py.payable_amount
      from public.contractor_team_worker_payables py
      where py.team_id = v_team_id
        and py.worker_profile_id = v_worker_profile_id
      order by case when py.work_entry_id = v_work_entry_id then 0 else 1 end, py.created_at, py.id
      for update
    loop
      exit when v_remaining <= 0;

      select coalesce(sum(pm.payable_applied_amount), 0)
        into v_paid
      from public.contractor_team_worker_payments pm
      where pm.payable_id = v_payable.id
        and pm.deleted_at is null;

      v_due := greatest(v_payable.payable_amount - v_paid, 0);
      if v_due > 0 then
        v_apply := least(v_remaining, v_due);
        select public.record_contractor_team_worker_payment(
          v_team_number,
          v_payable.id,
          v_apply,
          v_paid_at,
          coalesce(v_payment_note, 'AI recorded payment to ' || coalesce(v_worker_name, 'team worker'))
        ) into v_payment_id;
        v_payment_ids := array_append(v_payment_ids, v_payment_id);
        v_remaining := v_remaining - v_apply;
      end if;
    end loop;

    -- Any amount above outstanding earnings is an advance, recorded against the
    -- latest payable through the existing RPC (never as an untracked payment).
    if v_remaining > 0 then
      select py.id
        into v_payable_id
      from public.contractor_team_worker_payables py
      where py.team_id = v_team_id
        and py.worker_profile_id = v_worker_profile_id
      order by py.created_at desc, py.id desc
      limit 1
      for update;

      if v_payable_id is null then
        raise exception 'No payable exists for this worker; add Work first before recording an advance';
      end if;

      select public.record_contractor_team_worker_payment(
        v_team_number,
        v_payable_id,
        v_remaining,
        v_paid_at,
        coalesce(v_payment_note, 'AI recorded advance payment to ' || coalesce(v_worker_name, 'team worker'))
      ) into v_payment_id;
      v_payment_ids := array_append(v_payment_ids, v_payment_id);
      v_remaining := 0;
    end if;

    -- Exactly one Expense Manager row deducts the actual paid cash amount.
    insert into public.expense_transactions (
      user_id, type, amount, account_id, category_id, date, note
    )
    values (
      v_user_id,
      'expense',
      v_payment_amount,
      v_cash_account_id,
      v_expense_category_id,
      (v_paid_at at time zone 'Asia/Karachi')::date,
      coalesce(v_payment_note, 'Paid to ' || coalesce(v_worker_name, 'team worker'))
    )
    returning id into v_expense_transaction_id;
  end if;

  -- 3) Personal Diary always records the confirmed bundle.
  insert into public.worker_diary_entries (
    worker_profile_id, entry_type, title, content, completed, event_timezone
  )
  values (
    v_diary_worker_profile_id,
    'note',
    'Work Social AI · ' || coalesce(v_worker_name, 'Team work'),
    v_diary_note,
    null,
    null
  )
  returning id into v_diary_entry_id;

  -- The pending action is claimed and completed in the same database transaction.
  update public.ai_pending_actions
     set status = 'confirmed'
   where id = p_pending_action_id
     and user_id = v_user_id
     and status = 'pending';

  if not found then
    raise exception 'Work Bundle confirmation was already consumed';
  end if;

  return jsonb_build_object(
    'success', true,
    'team_id', v_team_id,
    'worker_profile_id', v_worker_profile_id,
    'worker_name', v_worker_name,
    'work_entry_id', v_work_entry_id,
    'earned_amount', v_work_total,
    'payable_id', case when v_work_entry_id is not null then (
      select py.id from public.contractor_team_worker_payables py where py.work_entry_id = v_work_entry_id
    ) else null end,
    'payable_created', v_work_entry_id is not null,
    'payment_amount', v_payment_amount,
    'cash_deducted', v_payment_amount,
    'payment_ids', to_jsonb(v_payment_ids),
    'expense_transaction_id', v_expense_transaction_id,
    'diary_entry_id', v_diary_entry_id
  );
end;
$function$;

revoke all on function public.commit_ai_work_bundle(uuid) from public, anon;
grant execute on function public.commit_ai_work_bundle(uuid) to authenticated;
