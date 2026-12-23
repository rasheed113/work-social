-- Allow authenticated Page publishers to submit Page posts.
-- The existing page_posts_member_insert RLS policy remains the authorization boundary.

begin;

grant insert (page_id, author_id, content, media_urls, visibility)
  on public.page_posts to authenticated;

commit;
