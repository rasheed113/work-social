-- Isolate Work Social AI history and confirmations by the authenticated user's active Account / Work Mode.
-- Existing conversations/actions are preserved as legacy and are never silently reassigned to a mode.
alter table public.ai_conversations
  add column if not exists account_mode text not null default 'legacy'
  check (account_mode in ('salary_person','contract','contractor','legacy'));

alter table public.ai_pending_actions
  add column if not exists account_mode text not null default 'legacy'
  check (account_mode in ('salary_person','contract','contractor','legacy'));

create index if not exists ai_conversations_user_mode_updated_idx
  on public.ai_conversations(user_id, account_mode, updated_at desc);

create index if not exists ai_pending_actions_user_mode_status_idx
  on public.ai_pending_actions(user_id, account_mode, status, expires_at);

comment on column public.ai_conversations.account_mode is
  'Server-validated account context. legacy rows are intentionally excluded from mode-specific AI history.';
comment on column public.ai_pending_actions.account_mode is
  'Server-validated account context bound to the originating conversation; legacy actions cannot be confirmed in a new mode.';
