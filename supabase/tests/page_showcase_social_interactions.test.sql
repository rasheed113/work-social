\set ON_ERROR_STOP on
-- The Pages-only disposable CI database does not load the app-wide notification
-- migration. Supply a transaction-scoped no-op target if that RPC is absent.
do $notification_stub$
begin
 if to_regprocedure('public.create_notification(uuid,uuid,text,uuid,uuid,jsonb)') is null then
  execute $sql$create function public.create_notification(uuid,uuid,text,uuid,uuid,jsonb)
    returns void language plpgsql as 'begin return; end;'$sql$;
 end if;
end
$notification_stub$;

begin;
do $$
declare t text;
begin
 foreach t in array array['page_showcase_reactions','page_showcase_comments','page_showcase_comment_reactions'] loop
  if to_regclass(format('public.%I',t)) is null then raise exception 'Missing table %',t; end if;
  if not exists(select 1 from pg_class where oid=to_regclass(format('public.%I',t)) and relrowsecurity) then raise exception 'RLS disabled on %',t; end if;
 end loop;
 if not exists(select 1 from pg_trigger where tgrelid='public.page_showcase_comments'::regclass and tgname='page_showcase_comments_prepare_before' and not tgisinternal) then raise exception 'Showcase reply integrity trigger missing'; end if;
 if has_table_privilege('anon','public.page_showcase_comments','INSERT') then raise exception 'anon has Showcase INSERT'; end if;
end $$;
do $profile_stub$
begin
 if to_regclass('public.profiles') is null then
  execute 'create table public.profiles (id uuid primary key, username text, display_name text, avatar_url text)';
 end if;
end
$profile_stub$;
insert into auth.users(id,instance_id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at) values
('50000000-0000-4000-8000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','showcase-owner@example.invalid','',now(),'{"provider":"email","providers":["email"]}','{}',now(),now()),
('50000000-0000-4000-8000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','showcase-follower@example.invalid','',now(),'{"provider":"email","providers":["email"]}','{}',now(),now());
insert into public.profiles(id,username,display_name) values
('50000000-0000-4000-8000-000000000001','showcaseowner','Showcase Owner'),
('50000000-0000-4000-8000-000000000002','showcasefollower','Showcase Follower')
on conflict (id) do update set username=excluded.username,display_name=excluded.display_name;
insert into public.pages(id,owner_id,name,slug,category,settings) values
('60000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','Showcase fixture','showcase-fixture','Community','{"post_approval":false,"reviews_enabled":true,"comments_enabled":true,"who_can_publish":"admin_editor"}');
set local role authenticated;
select set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"50000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
insert into public.page_showcase(page_id,title,visibility,created_by) values('60000000-0000-4000-8000-000000000001','Public Showcase','public','50000000-0000-4000-8000-000000000001');
select set_config('test.showcase_id',id::text,true) from public.page_showcase where title='Public Showcase';
insert into public.page_showcase(page_id,title,visibility,created_by) values('60000000-0000-4000-8000-000000000001','Private Showcase','private','50000000-0000-4000-8000-000000000001');
select set_config('test.private_showcase_id',id::text,true) from public.page_showcase where title='Private Showcase';
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"50000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
insert into public.page_showcase_reactions(showcase_id,profile_id,reaction) values(current_setting('test.showcase_id')::uuid,'50000000-0000-4000-8000-000000000002','love');
insert into public.page_showcase_comments(showcase_id,page_id,profile_id,content) values(current_setting('test.showcase_id')::uuid,'60000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000002','Root comment');
insert into public.page_showcase_comments(showcase_id,page_id,profile_id,parent_comment_id,content) select showcase_id,page_id,'50000000-0000-4000-8000-000000000002',id,'@showcaseowner Thank you' from public.page_showcase_comments where content='Root comment';
insert into public.page_showcase_comment_reactions(comment_id,profile_id,reaction) select id,'50000000-0000-4000-8000-000000000002','laugh' from public.page_showcase_comments where content='Root comment';
do $$ declare a int;b int;c int;begin select count(*) into a from public.page_showcase_reactions;select count(*) into b from public.page_showcase_comments;select count(*) into c from public.page_showcase_comment_reactions;if a<>1 or b<>2 or c<>1 then raise exception 'Showcase social persistence failed: %, %, %',a,b,c;end if;raise notice 'PASS: Showcase reactions, comments, replies and comment reactions persist';end $$;
do $nested_reply$
declare reply_id uuid; item_id uuid;
begin
 select id,showcase_id into reply_id,item_id from public.page_showcase_comments where content='@showcaseowner Thank you';
 begin
  insert into public.page_showcase_comments(showcase_id,page_id,profile_id,parent_comment_id,content)
  values(item_id,'60000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000002',reply_id,'Nested reply must fail');
  raise exception 'FAIL: nested Showcase reply inserted';
 exception when raise_exception then
  if sqlerrm like 'FAIL:%' then raise; end if;
  raise notice 'PASS: nested Showcase reply rejected by trigger';
 end;
end
$nested_reply$;

do $private_check$
begin
 begin
  insert into public.page_showcase_comments(showcase_id,page_id,profile_id,content)
  values(current_setting('test.private_showcase_id')::uuid,'60000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000002','No access');
  raise exception 'FAIL: follower commented on private Showcase';
 exception when insufficient_privilege then
  raise notice 'PASS: private Showcase write denied';
 end;
end
$private_check$;

reset role;
rollback;
\echo '=== RESULT: Page Showcase social schema/RLS test passed ==='
