-- Structural/security regression checks for status reactions and Inbox replies.
-- Run after 20261222090000_work_social_status_reactions_and_inbox_replies.sql
do $test$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='work_social_status_reactions'
      and column_name='status_id' and is_nullable='NO'
  ) then raise exception 'Status reaction table/status_id missing'; end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid='public.work_social_status_reactions'::regclass
      and conname='work_social_status_reactions_unique'
  ) then raise exception 'One-reaction-per-viewer uniqueness missing'; end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='work_social_status_replies'
      and column_name='message_id' and is_nullable='NO'
  ) then raise exception 'Status reply to Inbox message mapping missing'; end if;

  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='work_social_status_reactions'
      and policyname='status owners and reactors read reactions'
  ) then raise exception 'Status reaction read policy missing'; end if;

  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='work_social_status_replies'
      and policyname='status owners and repliers read replies'
  ) then raise exception 'Status reply read policy missing'; end if;

  if has_table_privilege('authenticated','public.work_social_status_reactions','INSERT')
     or has_table_privilege('authenticated','public.work_social_status_reactions','UPDATE')
     or has_table_privilege('authenticated','public.work_social_status_reactions','DELETE')
     or has_table_privilege('authenticated','public.work_social_status_replies','INSERT') then
    raise exception 'Clients must write status interactions only through validated RPCs';
  end if;

  if not has_function_privilege('authenticated','public.react_to_work_social_status(uuid,text)','EXECUTE')
     or not has_function_privilege('authenticated','public.reply_to_work_social_status(uuid,text)','EXECUTE')
     or has_function_privilege('anon','public.react_to_work_social_status(uuid,text)','EXECUTE')
     or has_function_privilege('anon','public.reply_to_work_social_status(uuid,text)','EXECUTE') then
    raise exception 'Status interaction RPC grants are incorrect';
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public'
      and tablename='work_social_status_reactions'
  ) then raise exception 'Status reactions are not published to Realtime'; end if;

  if not exists (
    select 1 from pg_trigger
    where tgrelid='public.messages'::regclass
      and tgname='trg_notify_message' and not tgisinternal
  ) then raise exception 'Inbox message notification trigger missing'; end if;

end;
$test$;
