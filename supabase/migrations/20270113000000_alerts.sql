-- Marks a request when someone should be emailed about it: the team when a
-- payment arrives, the owner when the website goes live. The send-alerts
-- function emails and clears the mark, so each change is sent once and a failed
-- email stays due.
alter table public.site_requests
  add column if not exists alert_due boolean not null default false;

create or replace function public.mark_alert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.alert_due := new.status in ('pending', 'approved');
  return new;
end;
$$;
revoke all on function public.mark_alert() from public, anon, authenticated;

create trigger site_requests_mark_alert
  before update of status on public.site_requests
  for each row when (old.status is distinct from new.status)
  execute function public.mark_alert();
