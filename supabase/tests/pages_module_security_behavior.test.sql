-- Behavioral RLS regression tests for PR #283.
-- MUST run only against a disposable Supabase local database.
-- All identities and records below are throwaway fixtures created in this test DB.

\set ON_ERROR_STOP on
\echo '=== Pages module: four behavioral security regression tests ==='

begin;

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
) values
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'pages-owner@example.invalid', '', now(),
   '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'pages-editor@example.invalid', '', now(),
   '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('10000000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'pages-follower@example.invalid', '', now(),
   '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('10000000-0000-4000-8000-000000000004', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'pages-second-owner@example.invalid', '', now(),
   '{"provider":"email","providers":["email"]}', '{}', now(), now());

insert into public.pages (id, owner_id, name, slug, category)
values (
  '20000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001',
  'Disposable RLS Test Page',
  'disposable-rls-test-page',
  'Community'
);

-- The page insert trigger creates the first owner membership.
insert into public.page_members (page_id, user_id, role, invited_by)
values (
  '20000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000002',
  'editor',
  '10000000-0000-4000-8000-000000000001'
);

insert into public.page_followers (page_id, user_id)
values (
  '20000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000003'
);

insert into public.page_audit_log (page_id, actor_id, action, reason)
values (
  '20000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001',
  'test_fixture',
  'Disposable fixture proving audit-log visibility is restricted'
);

-- TEST 1: A follower cannot create a page post.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claims',
  '{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
do $test$
begin
  begin
    insert into public.page_posts (page_id, author_id, content)
    values (
      '20000000-0000-4000-8000-000000000001',
      '10000000-0000-4000-8000-000000000003',
      'Follower must not be able to publish'
    );
    raise exception 'FAIL: follower unexpectedly created a page post';
  exception
    when insufficient_privilege then
      raise notice 'PASS 1/4: follower post creation rejected by RLS (SQLSTATE 42501)';
  end;
end;
$test$;
reset role;

-- TEST 2: An editor can create a post, but cannot change its status.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims',
  '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
-- Omit the server-generated id: authenticated clients are not granted
-- permission to supply primary keys explicitly.
insert into public.page_posts (page_id, author_id, content)
values (
  '20000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000002',
  'Editor-created pending post'
);
do $test$
declare
  v_updated integer;
  v_status text;
begin
  update public.page_posts
    set status = 'published'
    where page_id = '20000000-0000-4000-8000-000000000001'
      and author_id = '10000000-0000-4000-8000-000000000002'
      and content = 'Editor-created pending post';
  get diagnostics v_updated = row_count;

  select status into v_status
    from public.page_posts
    where page_id = '20000000-0000-4000-8000-000000000001'
      and author_id = '10000000-0000-4000-8000-000000000002'
      and content = 'Editor-created pending post';

  if v_updated <> 0 or v_status <> 'pending' then
    raise exception 'FAIL: editor changed post status (updated rows %, current status %)',
      v_updated, v_status;
  end if;

  raise notice 'PASS 2/4: editor created post; status update affected 0 rows and status remains pending';
end;
$test$;

reset role;

-- TEST 3: A real page team member with editor role cannot read the page audit log.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims',
  '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $test$
declare
  v_visible_rows integer;
begin
  select count(*) into v_visible_rows
    from public.page_audit_log
    where page_id = '20000000-0000-4000-8000-000000000001';

  if v_visible_rows <> 0 then
    raise exception 'FAIL: non-admin member can see % audit rows', v_visible_rows;
  end if;

  raise notice 'PASS 3/4: page editor member sees 0 audit-log rows under RLS';
end;
$test$;
reset role;

-- TEST 4: A second owner membership for the same page is rejected.
do $test$
begin
  begin
    insert into public.page_members (page_id, user_id, role, invited_by)
    values (
      '20000000-0000-4000-8000-000000000001',
      '10000000-0000-4000-8000-000000000004',
      'owner',
      '10000000-0000-4000-8000-000000000001'
    );
    raise exception 'FAIL: second owner membership unexpectedly inserted';
  exception
    when unique_violation then
      raise notice 'PASS 4/4: second owner rejected by page_members_one_owner_per_page_uidx';
  end;
end;
$test$;

commit;
\echo '=== RESULT: 4/4 behavioral security tests passed ==='
