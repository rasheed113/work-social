alter table public.user_settings
  add column if not exists work_mode text;

alter table public.user_settings
  drop constraint if exists user_settings_work_mode_check;

alter table public.user_settings
  add constraint user_settings_work_mode_check
  check (work_mode is null or work_mode in ('salary_person', 'contract', 'contractor'));

insert into public.user_settings as current_settings (profile_id, work_mode, email_notifications, is_private_account)
select
  p.id,
  case
    when ca.profile_id is not null then 'contractor'
    when wp.worker_type in ('salary_person', 'contract') then wp.worker_type
    else null
  end,
  true,
  false
from public.profiles p
left join public.contractor_accounts ca on ca.profile_id = p.id
left join public.worker_profiles wp on wp.profile_id = p.id
where ca.profile_id is not null or wp.worker_type in ('salary_person', 'contract')
on conflict (profile_id) do update
set work_mode = coalesce(current_settings.work_mode, excluded.work_mode),
    updated_at = now();
