-- Page post social-interaction schema and RLS behavior regression tests.
-- MUST run only against the disposable local Supabase database in CI.
\set ON_ERROR_STOP on

begin;

do $test$
declare
  v_table text;
  v_expected text[] := array['page_post_reactions','page_post_comments','page_post_comment_reactions'];
begin
  foreach v_table in array v_expected loop
    if to_regclass(format('public.%I', v_table)) is null then
      raise exception 'Missing Page social table public.%', v_table;
    end if;
    if not exists (
      select 1 from pg_class c
      where c.oid = to_regclass(format('public.%I', v_table))
        and c.relrowsecurity
    ) then
      raise exception 'RLS is disabled on public.%', v_table;
    end if;
  end loop;

  if not exists (select 1 from pg_constraint where conrelid='public.page_post_reactions'::regclass and conname='page_post_reactions_post_profile_key') then
    raise exception 'One-reaction-per-user post constraint is missing';
  end if;
  if not exists (select 1 from pg_constraint where conrelid='public.page_post_comment_reactions'::regclass and conname='page_post_comment_reactions_comment_profile_key') then
    raise exception 'One-reaction-per-user comment constraint is missing';
  end if;
  if not exists (select 1 from pg_trigger where tgrelid='public.page_post_comments'::regclass and tgname='page_post_comments_prepare_before' and not tgisinternal) then
    raise exception 'Page comment/reply integrity trigger is missing';
  end if;
  if has_table_privilege('anon','public.page_post_reactions','INSERT')
    or has_table_privilege('anon','public.page_post_comments','INSERT')
    or has_table_privilege('anon','public.page_post_comment_reactions','INSERT') then
    raise exception 'Anonymous role unexpectedly has Page social write privileges';
  end if;
end;
$test$;

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('30000000-0000-4000-8000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','page-social-owner@example.invalid','',now(),'{"provider":"email","providers":["email"]}','{}',now(),now()),
  ('30000000-0000-4000-8000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','page-social-follower@example.invalid','',now(),'{"provider":"email","providers":["email"]}','{}',now(),now());

insert into public.pages (id, owner_id, name, slug, category, settings) values
  ('40000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','Published social fixture','page-social-published','Community','{"post_approval":false,"reviews_enabled":true,"comments_enabled":true,"who_can_publish":"admin_editor"}'),
  ('40000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000001','Pending social fixture','page-social-pending','Community','{"post_approval":true,"reviews_enabled":true,"comments_enabled":true,"who_can_publish":"admin_editor"}');

-- Owner publishes on the first Page (approval disabled) and creates a pending
-- post on the second Page (approval enabled), using the real post insert trigger.
set local role authenticated;
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"30000000-0000-4000-8000-000000000001","role":"authenticated"}',true);

insert into public.page_posts (page_id, author_id, content)
values ('40000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','Published Page post fixture');
insert into public.page_posts (page_id, author_id, content)
values ('40000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000001','Pending Page post fixture');
select set_config('test.pending_page_post_id', id::text, true)
from public.page_posts
where page_id='40000000-0000-4000-8000-000000000002' and content='Pending Page post fixture';
reset role;

-- A follower can react/comment/reply on a published Page post.
set local role authenticated;
select set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"30000000-0000-4000-8000-000000000002","role":"authenticated"}',true);

insert into public.page_post_reactions (post_id, profile_id, reaction)
select id, '30000000-0000-4000-8000-000000000002', 'love'
from public.page_posts where page_id='40000000-0000-4000-8000-000000000001' and content='Published Page post fixture';

insert into public.page_post_comments (post_id, page_id, profile_id, content)
select id, page_id, '30000000-0000-4000-8000-000000000002', 'Root comment fixture'
from public.page_posts where page_id='40000000-0000-4000-8000-000000000001' and content='Published Page post fixture';

insert into public.page_post_comments (post_id, page_id, profile_id, parent_comment_id, content)
select root.post_id, root.page_id, '30000000-0000-4000-8000-000000000002', root.id, 'First-level reply fixture'
from public.page_post_comments root
where root.content='Root comment fixture';

insert into public.page_post_comment_reactions (comment_id, profile_id, reaction)
select id, '30000000-0000-4000-8000-000000000002', 'laugh'
from public.page_post_comments where content='Root comment fixture';

do $test$
declare
  v_post_reactions integer;
  v_comments integer;
  v_comment_reactions integer;
begin
  select count(*) into v_post_reactions from public.page_post_reactions;
  select count(*) into v_comments from public.page_post_comments;
  select count(*) into v_comment_reactions from public.page_post_comment_reactions;
  if v_post_reactions <> 1 or v_comments <> 2 or v_comment_reactions <> 1 then
    raise exception 'Published Page interaction persistence failed: post reactions %, comments %, comment reactions %',
      v_post_reactions, v_comments, v_comment_reactions;
  end if;
  raise notice 'PASS: follower can persist Page post reaction, root comment, reply and comment reaction';
end;
$test$;

-- A follower cannot react to a post still awaiting approval.
do $test$
begin
  begin
    insert into public.page_post_reactions (post_id, profile_id, reaction)
    values (current_setting('test.pending_page_post_id')::uuid, '30000000-0000-4000-8000-000000000002', 'like');
    raise exception 'FAIL: follower reacted to a pending Page post';
  exception
    when insufficient_privilege then
      raise notice 'PASS: pending Page post reaction rejected by RLS';
  end;
end;
$test$;

-- The database rejects nested replies beyond one level.
do $test$
declare
  v_reply_id uuid;
  v_post_id uuid;
  v_page_id uuid;
begin
  select id, post_id, page_id into v_reply_id, v_post_id, v_page_id
  from public.page_post_comments where content='First-level reply fixture';

  begin
    insert into public.page_post_comments (post_id, page_id, profile_id, parent_comment_id, content)
    values (v_post_id, v_page_id, '30000000-0000-4000-8000-000000000002', v_reply_id, 'Nested reply must fail');
    raise exception 'FAIL: nested Page reply unexpectedly inserted';
  exception
    when insufficient_privilege then
      raise notice 'PASS: nested Page reply rejected by RLS';
    when raise_exception then
      if sqlerrm like 'FAIL:%' then raise; end if;
      raise notice 'PASS: nested Page reply rejected by database trigger';
  end;
end;
$test$;

reset role;
rollback;

\echo '=== RESULT: Page post social-interaction schema and RLS tests passed ==='
