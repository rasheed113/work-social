-- Contractor Team Payment Distribution.
-- Additive ledger: preserves the existing payable/advance and live work-monitoring logic.

create table if not exists public.contractor_team_company_receipts (
  id uuid primary key default gen_random_uuid(),
  team_id bigint not null references public.contractor_teams(id) on delete cascade,
  amount numeric(24,4) not null check (amount > 0),
  received_at timestamptz not null default now(),
  note text,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists contractor_team_company_receipts_team_date_idx
  on public.contractor_team_company_receipts(team_id,received_at desc,id desc)
  where deleted_at is null;

create table if not exists public.contractor_team_payment_distributions (
  id uuid primary key default gen_random_uuid(),
  team_id bigint not null references public.contractor_teams(id) on delete cascade,
  worker_profile_id uuid not null references public.worker_profiles(id) on delete restrict,
  amount numeric(24,4) not null check (amount > 0),
  paid_at timestamptz not null default now(),
  note text,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists contractor_team_payment_distributions_team_date_idx
  on public.contractor_team_payment_distributions(team_id,paid_at desc,id desc)
  where deleted_at is null;
create index if not exists contractor_team_payment_distributions_worker_idx
  on public.contractor_team_payment_distributions(team_id,worker_profile_id,paid_at desc)
  where deleted_at is null;

alter table public.contractor_team_company_receipts enable row level security;
alter table public.contractor_team_payment_distributions enable row level security;
revoke all on table public.contractor_team_company_receipts from anon,authenticated;
revoke all on table public.contractor_team_payment_distributions from anon,authenticated;
grant select on table public.contractor_team_company_receipts to authenticated;
grant select on table public.contractor_team_payment_distributions to authenticated;

drop policy if exists contractor_team_company_receipts_owner_select on public.contractor_team_company_receipts;
create policy contractor_team_company_receipts_owner_select on public.contractor_team_company_receipts
  for select to authenticated using (
    exists(select 1 from public.contractor_teams t where t.id=team_id and t.leader_profile_id=(select auth.uid()))
  );
drop policy if exists contractor_team_payment_distributions_owner_select on public.contractor_team_payment_distributions;
create policy contractor_team_payment_distributions_owner_select on public.contractor_team_payment_distributions
  for select to authenticated using (
    exists(select 1 from public.contractor_teams t where t.id=team_id and t.leader_profile_id=(select auth.uid()))
  );

-- The existing team worker Finance ledger is worker_team_finance_received.
-- Each new distribution owns exactly one received-ledger row, updated/deleted atomically.
alter table public.worker_team_finance_received
  add column if not exists source_distribution_id uuid;
create unique index if not exists worker_team_finance_received_source_distribution_uidx
  on public.worker_team_finance_received(source_distribution_id)
  where source_distribution_id is not null;

create or replace function private.sync_contractor_team_distribution_to_worker_finance()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_received_id uuid;
begin
  if tg_op='DELETE' or (tg_op='UPDATE' and new.deleted_at is not null) then
    delete from public.worker_team_finance_received
     where source_distribution_id=case when tg_op='DELETE' then old.id else new.id end;
    if tg_op='DELETE' then return old; else return new; end if;
  end if;

  select id into v_received_id
    from public.worker_team_finance_received
   where source_distribution_id=new.id
   limit 1;

  if v_received_id is null then
    insert into public.worker_team_finance_received(
      team_id,worker_profile_id,amount,received_at,note,created_by,source_distribution_id
    ) values (
      new.team_id,new.worker_profile_id,new.amount,new.paid_at,new.note,new.created_by,new.id
    );
  else
    update public.worker_team_finance_received
       set team_id=new.team_id,worker_profile_id=new.worker_profile_id,
           amount=new.amount,received_at=new.paid_at,note=new.note,created_by=new.created_by
     where id=v_received_id;
  end if;
  return new;
end;
$$;
revoke all on function private.sync_contractor_team_distribution_to_worker_finance() from public,anon,authenticated;
drop trigger if exists contractor_team_distribution_worker_finance on public.contractor_team_payment_distributions;
create trigger contractor_team_distribution_worker_finance
  after insert or update of amount,paid_at,note,deleted_at,worker_profile_id,team_id
  on public.contractor_team_payment_distributions
  for each row execute function private.sync_contractor_team_distribution_to_worker_finance();

create or replace function public.record_contractor_team_company_receipt(
  p_team_id bigint,p_amount numeric,p_received_at timestamptz default now(),p_note text default null
) returns uuid language plpgsql security definer set search_path=''
as $$
declare v_id uuid;
begin
  if p_amount is null or p_amount<=0 then raise exception 'Received amount must be greater than zero'; end if;
  if not exists(select 1 from public.contractor_teams t where t.id=p_team_id and t.leader_profile_id=(select auth.uid())) then
    raise exception 'Team not found or access denied';
  end if;
  insert into public.contractor_team_company_receipts(team_id,amount,received_at,note,created_by)
  values(p_team_id,p_amount,coalesce(p_received_at,now()),nullif(btrim(p_note),''),(select auth.uid()))
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.record_contractor_team_company_receipt(bigint,numeric,timestamptz,text) from public,anon;
grant execute on function public.record_contractor_team_company_receipt(bigint,numeric,timestamptz,text) to authenticated;

create or replace function public.record_contractor_team_payment_distribution(
  p_team_id bigint,p_worker_profile_id uuid,p_amount numeric,p_paid_at timestamptz default now(),p_note text default null
) returns uuid language plpgsql security definer set search_path=''
as $$
declare v_id uuid;
begin
  if p_amount is null or p_amount<=0 then raise exception 'Payment amount must be greater than zero'; end if;
  if not exists(select 1 from public.contractor_teams t where t.id=p_team_id and t.leader_profile_id=(select auth.uid())) then
    raise exception 'Team not found or access denied';
  end if;
  if not exists(
    select 1 from public.contractor_team_members m
    join public.worker_profiles wp on wp.profile_id=m.profile_id
    where m.team_id=p_team_id and wp.id=p_worker_profile_id
  ) then raise exception 'Worker is not a member of this team'; end if;
  insert into public.contractor_team_payment_distributions(team_id,worker_profile_id,amount,paid_at,note,created_by)
  values(p_team_id,p_worker_profile_id,p_amount,coalesce(p_paid_at,now()),nullif(btrim(p_note),''),(select auth.uid()))
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.record_contractor_team_payment_distribution(bigint,uuid,numeric,timestamptz,text) from public,anon;
grant execute on function public.record_contractor_team_payment_distribution(bigint,uuid,numeric,timestamptz,text) to authenticated;

create or replace function public.update_contractor_team_company_receipt(
  p_team_id bigint,p_receipt_id uuid,p_amount numeric,p_received_at timestamptz,p_note text default null
) returns void language plpgsql security definer set search_path=''
as $$
begin
  if p_amount is null or p_amount<=0 then raise exception 'Received amount must be greater than zero'; end if;
  update public.contractor_team_company_receipts
     set amount=p_amount,received_at=coalesce(p_received_at,received_at),note=nullif(btrim(p_note),'')
   where id=p_receipt_id and team_id=p_team_id and deleted_at is null
     and exists(select 1 from public.contractor_teams t where t.id=p_team_id and t.leader_profile_id=(select auth.uid()));
  if not found then raise exception 'Receipt not found or access denied'; end if;
end;
$$;
revoke all on function public.update_contractor_team_company_receipt(bigint,uuid,numeric,timestamptz,text) from public,anon;
grant execute on function public.update_contractor_team_company_receipt(bigint,uuid,numeric,timestamptz,text) to authenticated;

create or replace function public.delete_contractor_team_company_receipt(p_team_id bigint,p_receipt_id uuid)
returns void language plpgsql security definer set search_path=''
as $$
begin
  update public.contractor_team_company_receipts set deleted_at=now()
   where id=p_receipt_id and team_id=p_team_id and deleted_at is null
     and exists(select 1 from public.contractor_teams t where t.id=p_team_id and t.leader_profile_id=(select auth.uid()));
  if not found then raise exception 'Receipt not found or access denied'; end if;
end;
$$;
revoke all on function public.delete_contractor_team_company_receipt(bigint,uuid) from public,anon;
grant execute on function public.delete_contractor_team_company_receipt(bigint,uuid) to authenticated;

create or replace function public.update_contractor_team_payment_distribution(
  p_team_id bigint,p_distribution_id uuid,p_amount numeric,p_paid_at timestamptz,p_note text default null
) returns void language plpgsql security definer set search_path=''
as $$
begin
  if p_amount is null or p_amount<=0 then raise exception 'Payment amount must be greater than zero'; end if;
  update public.contractor_team_payment_distributions
     set amount=p_amount,paid_at=coalesce(p_paid_at,paid_at),note=nullif(btrim(p_note),'')
   where id=p_distribution_id and team_id=p_team_id and deleted_at is null
     and exists(select 1 from public.contractor_teams t where t.id=p_team_id and t.leader_profile_id=(select auth.uid()));
  if not found then raise exception 'Payment not found or access denied'; end if;
end;
$$;
revoke all on function public.update_contractor_team_payment_distribution(bigint,uuid,numeric,timestamptz,text) from public,anon;
grant execute on function public.update_contractor_team_payment_distribution(bigint,uuid,numeric,timestamptz,text) to authenticated;

create or replace function public.delete_contractor_team_payment_distribution(p_team_id bigint,p_distribution_id uuid)
returns void language plpgsql security definer set search_path=''
as $$
begin
  update public.contractor_team_payment_distributions set deleted_at=now()
   where id=p_distribution_id and team_id=p_team_id and deleted_at is null
     and exists(select 1 from public.contractor_teams t where t.id=p_team_id and t.leader_profile_id=(select auth.uid()));
  if not found then raise exception 'Payment not found or access denied'; end if;
end;
$$;
revoke all on function public.delete_contractor_team_payment_distribution(bigint,uuid) from public,anon;
grant execute on function public.delete_contractor_team_payment_distribution(bigint,uuid) to authenticated;

create or replace function public.get_contractor_team_payment_distribution_summary(p_team_id bigint)
returns table(company_received numeric(24,4),workers_paid numeric(24,4),remaining numeric(24,4),personal_contribution numeric(24,4),workers_paid_count bigint)
language sql security definer stable set search_path=''
as $$
with scope as (
  select t.id from public.contractor_teams t where t.id=p_team_id and t.leader_profile_id=(select auth.uid())
),
r as (
  select coalesce(sum(x.amount),0)::numeric(24,4) amount
    from public.contractor_team_company_receipts x join scope s on s.id=x.team_id where x.deleted_at is null
),
p as (
  select coalesce(sum(x.amount),0)::numeric(24,4) amount,count(distinct x.worker_profile_id)::bigint worker_count
    from (
      select pm.worker_profile_id,pm.amount from public.contractor_team_worker_payments pm
       join scope s on s.id=pm.team_id where pm.deleted_at is null and pm.amount>0
      union all
      select d.worker_profile_id,d.amount from public.contractor_team_payment_distributions d
       join scope s on s.id=d.team_id where d.deleted_at is null and d.amount>0
    ) x
)
select r.amount,p.amount,(r.amount-p.amount)::numeric(24,4),greatest(p.amount-r.amount,0)::numeric(24,4),p.worker_count
  from r cross join p where exists(select 1 from scope);
$$;
revoke all on function public.get_contractor_team_payment_distribution_summary(bigint) from public,anon;
grant execute on function public.get_contractor_team_payment_distribution_summary(bigint) to authenticated;

create or replace function public.get_contractor_team_payment_distribution_workers(p_team_id bigint)
returns table(worker_profile_id uuid,work_id uuid,display_name text,username text,avatar_url text)
language sql security definer stable set search_path=''
as $$
select wp.id,wp.work_id,pr.display_name,pr.username,pr.avatar_url
  from public.contractor_team_members m
  join public.contractor_teams t on t.id=m.team_id and t.id=p_team_id and t.leader_profile_id=(select auth.uid())
  join public.worker_profiles wp on wp.profile_id=m.profile_id
  left join public.profiles pr on pr.id=wp.profile_id
 order by coalesce(pr.display_name,pr.username,''),m.joined_at;
$$;
revoke all on function public.get_contractor_team_payment_distribution_workers(bigint) from public,anon;
grant execute on function public.get_contractor_team_payment_distribution_workers(bigint) to authenticated;

create or replace function public.get_contractor_team_payment_distribution_history(p_team_id bigint)
returns table(id uuid,entry_kind text,worker_profile_id uuid,worker_name text,amount numeric(24,4),occurred_at timestamptz,note text)
language sql security definer stable set search_path=''
as $$
select x.id,'company_received'::text,null::uuid,null::text,x.amount,x.received_at,x.note
  from public.contractor_team_company_receipts x join public.contractor_teams t on t.id=x.team_id
 where x.team_id=p_team_id and t.leader_profile_id=(select auth.uid()) and x.deleted_at is null
union all
select x.id,'worker_payment'::text,x.worker_profile_id,coalesce(pr.display_name,pr.username,'Worker'),x.amount,x.paid_at,x.note
  from public.contractor_team_payment_distributions x join public.contractor_teams t on t.id=x.team_id
  join public.worker_profiles wp on wp.id=x.worker_profile_id left join public.profiles pr on pr.id=wp.profile_id
 where x.team_id=p_team_id and t.leader_profile_id=(select auth.uid()) and x.deleted_at is null
union all
select pm.id,'legacy_worker_payment'::text,pm.worker_profile_id,coalesce(pr.display_name,pr.username,'Worker'),pm.amount,pm.paid_at,pm.note
  from public.contractor_team_worker_payments pm join public.contractor_teams t on t.id=pm.team_id
  join public.worker_profiles wp on wp.id=pm.worker_profile_id left join public.profiles pr on pr.id=wp.profile_id
 where pm.team_id=p_team_id and t.leader_profile_id=(select auth.uid()) and pm.deleted_at is null
order by received_at desc,id desc;
$$;
revoke all on function public.get_contractor_team_payment_distribution_history(bigint) from public,anon;
grant execute on function public.get_contractor_team_payment_distribution_history(bigint) to authenticated;


-- Ensure the Data API immediately sees the new RPC signatures after migration.
notify pgrst, 'reload schema';
