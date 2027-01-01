-- Team members are listed by email, so they can be added before they sign up.
-- Access starts only once they have confirmed that email.
create table if not exists public.platform_admin_emails (
  email text primary key check (email = lower(trim(email)))
);
alter table public.platform_admin_emails enable row level security;
revoke all on table public.platform_admin_emails from anon, authenticated;

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.platform_admins where user_id = auth.uid()
  ) or exists (
    select 1 from auth.users u
    join public.platform_admin_emails a on a.email = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null
  );
$$;
