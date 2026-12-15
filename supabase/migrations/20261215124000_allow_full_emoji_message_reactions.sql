-- Allow arbitrary Unicode emoji reactions while preserving legacy reaction aliases.
-- Keep the existing authentication and conversation-membership checks in the RPC.
alter table public.message_reactions
  drop constraint if exists message_reactions_reaction_check;

alter table public.message_reactions
  add constraint message_reactions_reaction_check
  check (
    reaction = any (array['like','love','haha','wow','sad','angry']::text[])
    or (
      char_length(reaction) between 1 and 32
      and reaction !~ '[[:space:][:cntrl:]]'
    )
  );

create or replace function public.set_message_reaction(
  p_message_id uuid,
  p_reaction text
)
returns public.message_reactions
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  result public.message_reactions;
  normalized text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  normalized := case p_reaction
    when '😂' then 'haha'
    when '❤️' then 'love'
    when '👍' then 'like'
    when '😢' then 'sad'
    when '😡' then 'angry'
    when '😮' then 'wow'
    else p_reaction
  end;

  if normalized is null
     or char_length(normalized) not between 1 and 32
     or normalized ~ '[[:space:][:cntrl:]]' then
    raise exception 'Invalid reaction';
  end if;

  if not exists (
    select 1
    from public.messages m
    where m.id = p_message_id
      and m.deleted_at is null
      and public.is_conversation_member(m.conversation_id)
  ) then
    raise exception 'Message not found';
  end if;

  insert into public.message_reactions(message_id, profile_id, reaction)
  values (p_message_id, auth.uid(), normalized)
  on conflict (message_id, profile_id)
  do update set reaction = excluded.reaction, updated_at = now()
  returning * into result;

  return result;
end;
$function$;
