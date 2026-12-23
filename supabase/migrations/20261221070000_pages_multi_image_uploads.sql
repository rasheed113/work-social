-- Multi-image Page posts and Showcase with private, visibility-aware media storage.
-- Each selected image is preserved as uploaded; the bucket enforces a 20 MiB per-file limit.

begin;

alter table public.page_posts
  add constraint page_posts_media_urls_max_10_check
  check (cardinality(media_urls) <= 10);

alter table public.page_showcase
  add column image_urls text[] not null default '{}'::text[],
  add constraint page_showcase_image_urls_max_10_check
    check (cardinality(image_urls) <= 10);

-- Preserve all existing single-image Showcase records.
update public.page_showcase
set image_urls = array[image_url]
where nullif(btrim(image_url), '') is not null
  and cardinality(image_urls) = 0;

grant insert (page_id, title, description, image_url, image_urls, price, visibility, created_by)
  on public.page_showcase to authenticated;
grant update (title, description, image_url, image_urls, price, visibility)
  on public.page_showcase to authenticated;

-- Do not raise the shared avatars/post-media limits. Page media gets its own private bucket.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'page-media',
  'page-media',
  false,
  20971520,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[]
)
on conflict (id) do update
set name = excluded.name,
    public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Page media upload by authorized Page publisher"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'page-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and (storage.foldername(name))[2] = 'pages'
  and (storage.foldername(name))[3] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  and (
    (
      (storage.foldername(name))[4] = 'posts'
      and private.page_can_publish(((storage.foldername(name))[3])::uuid)
    )
    or (
      (storage.foldername(name))[4] = 'showcase'
      and private.page_has_role(((storage.foldername(name))[3])::uuid, array['owner', 'admin', 'editor']::text[])
    )
  )
);

-- Private-bucket signed URL reads are allowed only when the corresponding Page
-- content row is visible under its existing Page visibility RLS policy.
create policy "Page media read through visible Page content"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'page-media'
  and (storage.foldername(name))[2] = 'pages'
  and (storage.foldername(name))[3] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  and (
    exists (
      select 1
      from public.page_posts pp
      where pp.page_id = ((storage.foldername(name))[3])::uuid
        and pp.media_urls @> array[storage.objects.name]::text[]
    )
    or exists (
      select 1
      from public.page_showcase ps
      where ps.page_id = ((storage.foldername(name))[3])::uuid
        and ps.image_urls @> array[storage.objects.name]::text[]
    )
  )
);

create policy "Page media delete by uploader or Page manager"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'page-media'
  and (storage.foldername(name))[2] = 'pages'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or (
      (storage.foldername(name))[3] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      and private.page_has_role(((storage.foldername(name))[3])::uuid, array['owner', 'admin', 'editor']::text[])
    )
  )
);

commit;
