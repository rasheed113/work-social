begin;
create table public.page_showcase_reactions (
 id uuid primary key default gen_random_uuid(),
 showcase_id uuid not null references public.page_showcase(id) on delete cascade,
 profile_id uuid not null references auth.users(id) on delete cascade,
 reaction text not null check(reaction in ('like','love','haha','wow','sad','angry')),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 constraint page_showcase_reactions_item_profile_key unique(showcase_id,profile_id)
);
create index page_showcase_reactions_item_idx on public.page_showcase_reactions(showcase_id);
create table public.page_showcase_comments (
 id uuid primary key default gen_random_uuid(),
 showcase_id uuid not null references public.page_showcase(id) on delete cascade,
 page_id uuid not null references public.pages(id) on delete cascade,
 profile_id uuid not null references auth.users(id) on delete cascade,
 parent_comment_id uuid references public.page_showcase_comments(id) on delete cascade,
 content text not null check(char_length(btrim(content)) between 1 and 2000),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create index page_showcase_comments_item_created_idx on public.page_showcase_comments(showcase_id,created_at);
create index page_showcase_comments_parent_idx on public.page_showcase_comments(parent_comment_id,created_at);
create or replace function private.prepare_page_showcase_comment()
returns trigger language plpgsql security definer set search_path='' set row_security=off as $function$
declare expected_page uuid; parent_item uuid; parent_parent uuid;
begin
 select page_id into expected_page from public.page_showcase where id=new.showcase_id;
 if expected_page is null or expected_page<>new.page_id then raise exception 'Showcase comment Page mismatch'; end if;
 if new.parent_comment_id is not null then
  select showcase_id,parent_comment_id into parent_item,parent_parent from public.page_showcase_comments where id=new.parent_comment_id;
  if parent_item is distinct from new.showcase_id or parent_parent is not null then raise exception 'Showcase replies must be one level deep on the same item'; end if;
 end if;
 new.updated_at:=now();return new;
end;$function$;
revoke all on function private.prepare_page_showcase_comment() from public,anon,authenticated;
create trigger page_showcase_comments_prepare_before before insert or update of showcase_id,page_id,parent_comment_id,content on public.page_showcase_comments for each row execute function private.prepare_page_showcase_comment();
create table public.page_showcase_comment_reactions (
 id uuid primary key default gen_random_uuid(),
 comment_id uuid not null references public.page_showcase_comments(id) on delete cascade,
 profile_id uuid not null references auth.users(id) on delete cascade,
 reaction text not null check(reaction in ('like','dislike','angry','love','sad','laugh')),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 constraint page_showcase_comment_reactions_comment_profile_key unique(comment_id,profile_id)
);
create index page_showcase_comment_reactions_comment_idx on public.page_showcase_comment_reactions(comment_id);
alter table public.page_showcase_reactions enable row level security;
alter table public.page_showcase_comments enable row level security;
alter table public.page_showcase_comment_reactions enable row level security;
create policy page_showcase_reactions_visible_select on public.page_showcase_reactions for select to anon,authenticated using(
 exists(select 1 from public.page_showcase s join public.pages p on p.id=s.page_id where s.id=page_showcase_reactions.showcase_id and p.is_active and private.page_content_visible(s.page_id,s.visibility,s.created_by)));
create policy page_showcase_reactions_self_insert on public.page_showcase_reactions for insert to authenticated with check(
 profile_id=(select auth.uid()) and exists(select 1 from public.page_showcase s join public.pages p on p.id=s.page_id where s.id=page_showcase_reactions.showcase_id and p.is_active and private.page_content_visible(s.page_id,s.visibility,s.created_by)));
create policy page_showcase_reactions_self_update on public.page_showcase_reactions for update to authenticated using(
 profile_id=(select auth.uid()) and exists(select 1 from public.page_showcase s join public.pages p on p.id=s.page_id where s.id=page_showcase_reactions.showcase_id and p.is_active and private.page_content_visible(s.page_id,s.visibility,s.created_by)))
 with check(profile_id=(select auth.uid()) and exists(select 1 from public.page_showcase s join public.pages p on p.id=s.page_id where s.id=page_showcase_reactions.showcase_id and p.is_active and private.page_content_visible(s.page_id,s.visibility,s.created_by)));
create policy page_showcase_reactions_self_delete on public.page_showcase_reactions for delete to authenticated using(profile_id=(select auth.uid()));
create policy page_showcase_comments_visible_select on public.page_showcase_comments for select to anon,authenticated using(
 exists(select 1 from public.page_showcase s join public.pages p on p.id=s.page_id where s.id=page_showcase_comments.showcase_id and s.page_id=page_showcase_comments.page_id and p.is_active and private.page_content_visible(s.page_id,s.visibility,s.created_by)));
-- The SECURITY DEFINER trigger validates parent ownership/depth. No self-table
-- lookup in INSERT RLS, preventing recursive policy evaluation.
create policy page_showcase_comments_authenticated_insert on public.page_showcase_comments for insert to authenticated with check(
 profile_id=(select auth.uid()) and exists(select 1 from public.page_showcase s join public.pages p on p.id=s.page_id where s.id=page_showcase_comments.showcase_id and s.page_id=page_showcase_comments.page_id and p.is_active and private.page_content_visible(s.page_id,s.visibility,s.created_by)));
create policy page_showcase_comments_author_or_team_update on public.page_showcase_comments for update to authenticated using(
 (profile_id=(select auth.uid()) or private.page_has_role(page_id,array['owner','admin','editor']::text[]))
 and exists(select 1 from public.page_showcase s join public.pages p on p.id=s.page_id where s.id=page_showcase_comments.showcase_id and s.page_id=page_showcase_comments.page_id and p.is_active and private.page_content_visible(s.page_id,s.visibility,s.created_by)))
 with check((profile_id=(select auth.uid()) or private.page_has_role(page_id,array['owner','admin','editor']::text[]))
 and exists(select 1 from public.page_showcase s join public.pages p on p.id=s.page_id where s.id=page_showcase_comments.showcase_id and s.page_id=page_showcase_comments.page_id and p.is_active and private.page_content_visible(s.page_id,s.visibility,s.created_by)));
create policy page_showcase_comments_author_or_team_delete on public.page_showcase_comments for delete to authenticated using(
 (profile_id=(select auth.uid()) or private.page_has_role(page_id,array['owner','admin','editor']::text[]))
 and exists(select 1 from public.page_showcase s join public.pages p on p.id=s.page_id where s.id=page_showcase_comments.showcase_id and s.page_id=page_showcase_comments.page_id and p.is_active and private.page_content_visible(s.page_id,s.visibility,s.created_by)));
create policy page_showcase_comment_reactions_visible_select on public.page_showcase_comment_reactions for select to anon,authenticated using(
 exists(select 1 from public.page_showcase_comments c join public.page_showcase s on s.id=c.showcase_id join public.pages p on p.id=c.page_id where c.id=page_showcase_comment_reactions.comment_id and p.is_active and private.page_content_visible(s.page_id,s.visibility,s.created_by)));
create policy page_showcase_comment_reactions_self_insert on public.page_showcase_comment_reactions for insert to authenticated with check(
 profile_id=(select auth.uid()) and exists(select 1 from public.page_showcase_comments c join public.page_showcase s on s.id=c.showcase_id join public.pages p on p.id=c.page_id where c.id=page_showcase_comment_reactions.comment_id and p.is_active and private.page_content_visible(s.page_id,s.visibility,s.created_by)));
create policy page_showcase_comment_reactions_self_update on public.page_showcase_comment_reactions for update to authenticated using(
 profile_id=(select auth.uid()) and exists(select 1 from public.page_showcase_comments c join public.page_showcase s on s.id=c.showcase_id join public.pages p on p.id=c.page_id where c.id=page_showcase_comment_reactions.comment_id and p.is_active and private.page_content_visible(s.page_id,s.visibility,s.created_by)))
 with check(profile_id=(select auth.uid()) and exists(select 1 from public.page_showcase_comments c join public.page_showcase s on s.id=c.showcase_id join public.pages p on p.id=s.page_id where c.id=page_showcase_comment_reactions.comment_id and p.is_active and private.page_content_visible(s.page_id,s.visibility,s.created_by)));
create policy page_showcase_comment_reactions_self_delete on public.page_showcase_comment_reactions for delete to authenticated using(profile_id=(select auth.uid()));
revoke all privileges on table public.page_showcase_reactions,public.page_showcase_comments,public.page_showcase_comment_reactions from anon,authenticated;
grant select on public.page_showcase_reactions,public.page_showcase_comments,public.page_showcase_comment_reactions to anon,authenticated;
grant insert(showcase_id,profile_id,reaction) on public.page_showcase_reactions to authenticated;
grant update(showcase_id,profile_id,reaction) on public.page_showcase_reactions to authenticated;
grant delete on public.page_showcase_reactions to authenticated;
grant insert(showcase_id,page_id,profile_id,parent_comment_id,content) on public.page_showcase_comments to authenticated;
grant update(content,updated_at) on public.page_showcase_comments to authenticated;
grant delete on public.page_showcase_comments to authenticated;
grant insert(comment_id,profile_id,reaction) on public.page_showcase_comment_reactions to authenticated;
grant update(comment_id,profile_id,reaction) on public.page_showcase_comment_reactions to authenticated;
grant delete on public.page_showcase_comment_reactions to authenticated;
create or replace function public.notify_page_showcase_comment()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $function$
declare owner_id uuid; parent_author uuid; mentioned record;
begin
 select p.owner_id into owner_id from public.pages p where p.id=new.page_id;
 if new.parent_comment_id is not null then
  select profile_id into parent_author from public.page_showcase_comments where id=new.parent_comment_id;
  if parent_author is not null and parent_author<>new.profile_id then
   perform public.create_notification(parent_author,new.profile_id,'comment_reply',null,null,jsonb_build_object('entity_type','page_showcase','page_id',new.page_id,'showcase_id',new.showcase_id,'page_showcase_comment_id',new.id,'parent_comment_id',new.parent_comment_id));
  end if;
 elsif owner_id is not null and owner_id<>new.profile_id then
  perform public.create_notification(owner_id,new.profile_id,'comment',null,null,jsonb_build_object('entity_type','page_showcase','page_id',new.page_id,'showcase_id',new.showcase_id,'page_showcase_comment_id',new.id));
 end if;
 for mentioned in select distinct p.id from regexp_matches(coalesce(new.content,''),'@([A-Za-z0-9_]+)','g') as m join public.profiles p on lower(p.username)=lower(m[1]) where p.id<>new.profile_id loop
  perform public.create_notification(mentioned.id,new.profile_id,'mention_comment',null,null,jsonb_build_object('username',(select username from public.profiles where id=mentioned.id),'entity_type','page_showcase','page_id',new.page_id,'showcase_id',new.showcase_id,'page_showcase_comment_id',new.id));
 end loop;
 return new;
end;$function$;
revoke all on function public.notify_page_showcase_comment() from public,anon,authenticated;
create trigger page_showcase_comments_notify_after_insert after insert on public.page_showcase_comments for each row execute function public.notify_page_showcase_comment();
commit;
