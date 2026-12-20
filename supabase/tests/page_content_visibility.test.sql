-- Regression checks for Page post and Showcase visibility migration.
-- Run after the Pages foundation migration and this migration on a disposable database.

do $test$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='page_posts'
      and column_name='visibility' and is_nullable='NO'
  ) then raise exception 'Page visibility test failed: page_posts.visibility missing'; end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='page_showcase'
      and column_name='visibility' and is_nullable='NO'
  ) then raise exception 'Page visibility test failed: page_showcase.visibility missing'; end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='page_showcase'
      and column_name='created_by' and is_nullable='NO'
  ) then raise exception 'Page visibility test failed: page_showcase.created_by missing'; end if;

  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='page_posts'
      and policyname='page_posts_visible_select'
      and qual ilike '%page_content_visible%'
  ) then raise exception 'Page visibility test failed: visibility-aware Page post SELECT policy missing'; end if;

  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='page_showcase'
      and policyname='page_showcase_visibility_select'
      and qual ilike '%page_content_visible%'
  ) then raise exception 'Page visibility test failed: visibility-aware Showcase SELECT policy missing'; end if;

  if not exists (
    select 1 from pg_trigger
    where tgrelid='public.page_showcase'::regclass
      and tgname='page_showcase_guard_creator_before'
      and not tgisinternal
  ) then raise exception 'Page visibility test failed: Showcase creator guard trigger missing'; end if;

  if has_function_privilege('anon','private.guard_page_showcase_creator()','EXECUTE')
     or has_function_privilege('authenticated','private.guard_page_showcase_creator()','EXECUTE') then
    raise exception 'Page visibility test failed: Showcase creator trigger function is executable by client roles'; end if;

  if not has_function_privilege('anon','private.page_content_visible(uuid,text,uuid)','EXECUTE')
     or not has_function_privilege('authenticated','private.page_content_visible(uuid,text,uuid)','EXECUTE') then
    raise exception 'Page visibility test failed: visibility helper grants incorrect';
  end if;
end;
$test$;
