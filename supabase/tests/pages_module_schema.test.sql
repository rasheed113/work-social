-- Pages module schema/security regression checks.
-- Run against a disposable Supabase local database AFTER applying the Pages migration.
-- This test is catalog-only: it creates no users, rows, or other fixture data.

do $test$
declare
  v_table text;
  v_expected_tables text[] := array[
    'pages',
    'page_members',
    'page_posts',
    'page_followers',
    'page_reviews',
    'page_showcase',
    'page_audit_log'
  ];
  v_expected_policies text[] := array[
    'pages_public_active_or_owner_select',
    'pages_owner_insert',
    'pages_owner_update',
    'pages_owner_delete',
    'page_members_public_select',
    'page_members_owner_insert',
    'page_members_owner_update',
    'page_members_owner_delete',
    'page_posts_visible_select',
    'page_posts_member_insert',
    'page_posts_owner_admin_update',
    'page_posts_author_owner_admin_delete',
    'page_followers_public_select',
    'page_followers_self_insert',
    'page_followers_self_delete',
    'page_reviews_enabled_select',
    'page_reviews_self_insert',
    'page_reviews_self_or_owner_delete',
    'page_showcase_public_select',
    'page_showcase_member_insert',
    'page_showcase_member_update',
    'page_showcase_member_delete',
    'page_audit_log_owner_admin_select'
  ];
  v_policy text;
begin
  foreach v_table in array v_expected_tables loop
    if to_regclass(format('public.%I', v_table)) is null then
      raise exception 'Pages schema test failed: missing table public.%', v_table;
    end if;

    if not exists (
      select 1 from pg_class c
      where c.oid = to_regclass(format('public.%I', v_table))
        and c.relrowsecurity
    ) then
      raise exception 'Pages schema test failed: RLS disabled on public.%', v_table;
    end if;
  end loop;

  foreach v_policy in array v_expected_policies loop
    if not exists (
      select 1 from pg_policies
      where schemaname = 'public' and policyname = v_policy
    ) then
      raise exception 'Pages schema test failed: missing policy %', v_policy;
    end if;
  end loop;

  if not exists (
    select 1 from pg_index i
    join pg_class idx on idx.oid = i.indexrelid
    join pg_namespace n on n.oid = idx.relnamespace
    where n.nspname = 'public' and idx.relname = 'page_members_one_owner_per_page_uidx'
      and i.indisunique and i.indpred is not null
  ) then
    raise exception 'Pages schema test failed: one-owner partial unique index missing';
  end if;

  if not exists (
    select 1 from pg_trigger
    where tgrelid = 'public.pages'::regclass
      and tgname = 'pages_add_owner_member_after_insert'
      and not tgisinternal
  ) then
    raise exception 'Pages schema test failed: owner auto-membership trigger missing';
  end if;

  if not exists (
    select 1 from pg_trigger
    where tgrelid = 'public.pages'::regclass
      and tgname = 'pages_audit_update_after'
      and not tgisinternal
  ) then
    raise exception 'Pages schema test failed: page update audit trigger missing';
  end if;

  if not exists (
    select 1 from pg_trigger
    where tgrelid = 'public.page_posts'::regclass
      and tgname = 'page_posts_audit_delete_after'
      and not tgisinternal
  ) then
    raise exception 'Pages schema test failed: post delete audit trigger missing';
  end if;

  if not exists (select 1 from pg_trigger where tgrelid = 'public.pages'::regclass and tgname = 'pages_prepare_update_before' and not tgisinternal) then
    raise exception 'Pages schema test failed: updated_at trigger missing';
  end if;
  if not exists (select 1 from pg_trigger where tgrelid = 'public.page_members'::regclass and tgname = 'page_members_audit_role_after' and not tgisinternal) then
    raise exception 'Pages schema test failed: member role audit trigger missing';
  end if;
  if not exists (select 1 from pg_trigger where tgrelid = 'public.page_posts'::regclass and tgname = 'page_posts_prepare_insert_before' and not tgisinternal) then
    raise exception 'Pages schema test failed: post approval trigger missing';
  end if;

  if exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'page_audit_log'
      and cmd = 'INSERT'
  ) then
    raise exception 'Pages schema test failed: audit log has a client INSERT policy';
  end if;

  if has_table_privilege('anon', 'public.page_audit_log', 'INSERT')
     or has_table_privilege('authenticated', 'public.page_audit_log', 'INSERT') then
    raise exception 'Pages schema test failed: client role has audit log INSERT privilege';
  end if;

  -- Internal SECURITY DEFINER trigger functions must not inherit PostgreSQL's
  -- default PUBLIC EXECUTE privilege. Only the two RLS helper functions are callable.
  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private'
      and p.proname in (
        'add_page_owner_member',
        'prepare_page_update',
        'audit_page_update',
        'guard_page_owner_membership',
        'audit_page_member_role_change',
        'prepare_page_post',
        'audit_page_post_delete'
      )
      and (
        has_function_privilege('anon', p.oid, 'EXECUTE')
        or has_function_privilege('authenticated', p.oid, 'EXECUTE')
      )
  ) then
    raise exception 'Pages schema test failed: a Pages internal function is executable by a client role';
  end if;

  if not has_function_privilege('anon', 'private.page_has_role(uuid,text[])', 'EXECUTE')
     or not has_function_privilege('authenticated', 'private.page_has_role(uuid,text[])', 'EXECUTE')
     or not has_function_privilege('authenticated', 'private.page_can_publish(uuid)', 'EXECUTE')
     or has_function_privilege('anon', 'private.page_can_publish(uuid)', 'EXECUTE') then
    raise exception 'Pages schema test failed: RLS helper function grants are incorrect';
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.page_reviews'::regclass
      and conname = 'page_reviews_page_reviewer_key'
  ) then
    raise exception 'Pages schema test failed: one-review-per-user constraint missing';
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.pages'::regclass
      and conname = 'pages_settings_shape_check'
  ) then
    raise exception 'Pages schema test failed: settings shape constraint missing';
  end if;
end;
$test$;
