-- Durable 24-hour status reactions and Inbox replies.
-- All interaction writes pass through authenticated RPCs so a visible status owner
-- receives the interaction in the existing direct Inbox conversation.
create table if not exists public.work_social_status_reactions (
  id uuid primary key default gen_random_uuid(),
  status_id uuid not null references public.work_social_statuses(id) on delete cascade,
  reactor_id uuid not null references public.profiles(id) on delete cascade,
  reaction text not null check (
    char_length(reaction) between 1 and 32
    and reaction !~ '[[:space:][:cntrl:]]'
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint work_social_status_reactions_unique unique (status_id, reactor_id)
);
create index if not exists work_social_status_reactions_status_idx
  on public.work_social_status_reactions(status_id, created_at desc);

create table if not exists public.work_social_status_replies (
  id uuid primary key default gen_random_uuid(),
  status_id uuid not null references public.work_social_statuses(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  message_id uuid not null unique references public.messages(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists work_social_status_replies_status_idx
  on public.work_social_status_replies(status_id, created_at desc);

alter table public.work_social_status_reactions enable row level security;
alter table public.work_social_status_replies enable row level security;

drop policy if exists "status owners and reactors read reactions" on public.work_social_status_reactions;
create policy "status owners and reactors read reactions"
on public.work_social_status_reactions for select to authenticated
using (
  reactor_id = (select auth.uid())
  or exists (
    select 1 from public.work_social_statuses s
    where s.id = work_social_status_reactions.status_id
      and s.profile_id = (select auth.uid())
  )
);

drop policy if exists "status owners and repliers read replies" on public.work_social_status_replies;
create policy "status owners and repliers read replies"
on public.work_social_status_replies for select to authenticated
using (
  sender_id = (select auth.uid())
  or exists (
    select 1 from public.work_social_statuses s
    where s.id = work_social_status_replies.status_id
      and s.profile_id = (select auth.uid())
  )
);

grant select on public.work_social_status_reactions to authenticated;
grant select on public.work_social_status_replies to authenticated;
revoke all on public.work_social_status_reactions from public, anon, authenticated;
revoke all on public.work_social_status_replies from public, anon, authenticated;
grant select on public.work_social_status_reactions to authenticated;
grant select on public.work_social_status_replies to authenticated;

create or replace function public.react_to_work_social_status(
  p_status_id uuid,
  p_reaction text
)
returns public.work_social_status_reactions
language plpgsql
security definer
set search_path = ''
as $status_reaction$
declare
  v_owner uuid;
  v_conversation uuid;
  v_existing public.work_social_status_reactions;
  v_saved public.work_social_status_reactions;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if p_reaction is null or char_length(p_reaction) not between 1 and 32
     or p_reaction ~ '[[:space:][:cntrl:]]' then
    raise exception 'Invalid reaction';
  end if;

  select s.profile_id into v_owner
  from public.work_social_statuses s
  where s.id = p_status_id and s.expires_at > now();

  if v_owner is null or v_owner = auth.uid()
     or not private.can_view_work_social_status(v_owner) then
    raise exception 'Update is unavailable';
  end if;

  select * into v_existing
  from public.work_social_status_reactions
  where status_id = p_status_id and reactor_id = auth.uid();

  if found and v_existing.reaction = p_reaction then
    delete from public.work_social_status_reactions where id = v_existing.id;
    return null;
  end if;

  insert into public.work_social_status_reactions(status_id, reactor_id, reaction)
  values (p_status_id, auth.uid(), p_reaction)
  on conflict (status_id, reactor_id)
  do update set reaction = excluded.reaction, updated_at = now()
  returning * into v_saved;

  v_conversation := public.create_direct_conversation(v_owner);
  insert into public.messages(conversation_id, sender_id, content, message_type)
  values (v_conversation, auth.uid(), 'Reacted ' || p_reaction || ' to your 24-hour update', 'text');

  return v_saved;
end;
$status_reaction$;

create or replace function public.reply_to_work_social_status(
  p_status_id uuid,
  p_content text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $status_reply$
declare
  v_owner uuid;
  v_conversation uuid;
  v_message_id uuid;
  v_content text := btrim(coalesce(p_content, ''));
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if v_content = '' or char_length(v_content) > 4000 then
    raise exception 'Reply must contain 1 to 4000 characters';
  end if;

  select s.profile_id into v_owner
  from public.work_social_statuses s
  where s.id = p_status_id and s.expires_at > now();

  if v_owner is null or v_owner = auth.uid()
     or not private.can_view_work_social_status(v_owner) then
    raise exception 'Update is unavailable';
  end if;

  v_conversation := public.create_direct_conversation(v_owner);
  insert into public.messages(conversation_id, sender_id, content, message_type)
  values (v_conversation, auth.uid(), '↩ Reply to your 24-hour update:' || E'\n' || v_content, 'text')
  returning id into v_message_id;

  insert into public.work_social_status_replies(status_id, sender_id, message_id)
  values (p_status_id, auth.uid(), v_message_id);

  return v_message_id;
end;
$status_reply$;

revoke all on function public.react_to_work_social_status(uuid, text) from public, anon;
revoke all on function public.reply_to_work_social_status(uuid, text) from public, anon;
grant execute on function public.react_to_work_social_status(uuid, text) to authenticated;
grant execute on function public.reply_to_work_social_status(uuid, text) to authenticated;

do $status_interaction_publication$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public'
      and tablename = 'work_social_status_reactions'
  ) then
    alter publication supabase_realtime add table public.work_social_status_reactions;
  end if;
end;
$status_interaction_publication$;
