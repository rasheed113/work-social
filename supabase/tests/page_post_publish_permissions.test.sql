-- Regression checks for direct Page publishing and fixed Owner/Admin/Editor permissions.
-- Run after the Pages foundation, content visibility, and approval-removal migrations.

do $test$
declare
  v_trigger_source text;
  v_policy_qual text;
  v_policy_check text;
  v_settings_default text;
begin
  if (select column_default from information_schema.columns
      where table_schema='public' and table_name='page_posts' and column_name='status') not ilike '%published%' then
    raise exception 'Page publishing test failed: new post status default is not published';
  end if;

  select column_default into v_settings_default
  from information_schema.columns
  where table_schema='public' and table_name='pages' and column_name='settings';
  if v_settings_default ilike '%post_approval%' then
    raise exception 'Page publishing test failed: new Page settings default still contains post_approval';
  end if;

  if exists (select 1 from public.page_posts where status = 'pending') then
    raise exception 'Page publishing test failed: pending posts remain after migration';
  end if;

  if exists (
    select 1 from public.pages
    where settings ? 'post_approval'
  ) then
    raise exception 'Page publishing test failed: legacy post_approval setting remains';
  end if;

  select pg_get_functiondef('private.prepare_page_post()'::regprocedure)
    into v_trigger_source;
  if v_trigger_source not ilike '%page_can_publish%'
     or v_trigger_source not ilike '%new.status := ''published''%' then
    raise exception 'Page publishing test failed: insert trigger does not enforce fixed permissions and publish directly';
  end if;

  if has_function_privilege('anon','private.prepare_page_post()','EXECUTE')
     or has_function_privilege('authenticated','private.prepare_page_post()','EXECUTE') then
    raise exception 'Page publishing test failed: trigger-only function is executable by client roles';
  end if;

  select qual, with_check into v_policy_qual, v_policy_check
  from pg_policies
  where schemaname='public' and tablename='page_posts'
    and policyname='page_posts_member_insert';
  if v_policy_check is null or v_policy_check not ilike '%page_can_publish%' then
    raise exception 'Page publishing test failed: INSERT policy does not enforce Page publishing permission';
  end if;

  select qual into v_policy_qual
  from pg_policies
  where schemaname='public' and tablename='page_posts'
    and policyname='page_posts_visible_select';
  if v_policy_qual is null or v_policy_qual ilike '%pending%' then
    raise exception 'Page publishing test failed: public feed policy still contains approval workflow';
  end if;
end;
$test$;
