-- Catalog regression checks for Page multi-image uploads and private media visibility.
-- Run only against a disposable local Supabase database after the Pages migrations.

do $test$
declare
  v_limit bigint;
  v_public boolean;
  v_mimes text[];
  v_definition text;
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='page_showcase'
      and column_name='image_urls' and is_nullable='NO'
      and column_default is not null
  ) then
    raise exception 'Page media test failed: page_showcase.image_urls must be a non-null array with a default';
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid='public.page_showcase'::regclass
      and conname='page_showcase_image_urls_max_10_check'
      and pg_get_constraintdef(oid) ilike '%cardinality%'
  ) then
    raise exception 'Page media test failed: Showcase ten-photo database limit missing';
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid='public.page_posts'::regclass
      and conname='page_posts_media_urls_max_10_check'
      and pg_get_constraintdef(oid) ilike '%cardinality%'
  ) then
    raise exception 'Page media test failed: Page post ten-photo database limit missing';
  end if;

  select file_size_limit, public, allowed_mime_types
    into v_limit, v_public, v_mimes
  from storage.buckets
  where id='page-media';

  if not found or v_limit <> 20971520 or v_public is distinct from false then
    raise exception 'Page media test failed: page-media must be private with a 20 MiB per-file limit';
  end if;

  if v_mimes is distinct from array['image/jpeg','image/png','image/webp','image/gif']::text[] then
    raise exception 'Page media test failed: page-media MIME allow-list mismatch';
  end if;

  if not has_column_privilege('authenticated','public.page_posts','page_id','INSERT')
     or not has_column_privilege('authenticated','public.page_posts','author_id','INSERT')
     or not has_column_privilege('authenticated','public.page_posts','content','INSERT')
     or not has_column_privilege('authenticated','public.page_posts','media_urls','INSERT')
     or not has_column_privilege('authenticated','public.page_posts','visibility','INSERT') then
    raise exception 'Page media test failed: authenticated Page post INSERT column grants missing';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='page_posts'
      and policyname='page_posts_member_insert' and cmd='INSERT'
      and with_check ilike '%page_can_publish%'
  ) then
    raise exception 'Page media test failed: Page post INSERT RLS publishing guard missing';
  end if;

  if not has_column_privilege('authenticated','public.page_showcase','image_urls','INSERT')
     or not has_column_privilege('authenticated','public.page_showcase','image_urls','UPDATE') then
    raise exception 'Page media test failed: authenticated Showcase image_urls grants missing';
  end if;

  select qual into v_definition
  from pg_policies
  where schemaname='storage' and tablename='objects'
    and policyname='Page media read through visible Page content';
  if v_definition is null
     or v_definition not ilike '%page_posts%'
     or v_definition not ilike '%page_showcase%' then
    raise exception 'Page media test failed: signed reads are not linked to both Page content tables';
  end if;

  select with_check into v_definition
  from pg_policies
  where schemaname='storage' and tablename='objects'
    and policyname='Page media upload by authorized Page publisher';
  if v_definition is null
     or v_definition not ilike '%page_can_publish%'
     or v_definition not ilike '%page_has_role%' then
    raise exception 'Page media test failed: upload policy does not enforce Page publishing roles';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname='storage' and tablename='objects'
      and policyname='Page media delete by uploader or Page manager'
      and cmd='DELETE'
  ) then
    raise exception 'Page media test failed: restricted delete policy missing';
  end if;
end;
$test$;
