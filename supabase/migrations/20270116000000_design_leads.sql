-- Visitors who press Preview in the designer leave a mobile number, so the team
-- can follow up. Only the team can read them.

create table if not exists public.design_leads (
  phone text primary key check (phone ~ '^[6-9][0-9]{9}$'),
  email text not null default '' check (
    email = '' or (char_length(email) <= 200 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')
  ),
  pharmacy_name text not null default '' check (char_length(pharmacy_name) <= 120),
  city text not null default '' check (char_length(city) <= 80),
  state text not null default '' check (char_length(state) <= 60),
  pincode text not null default '' check (pincode ~ '^([1-9][0-9]{5})?$'),
  updated_at timestamptz not null default now()
);
create index if not exists design_leads_updated_idx on public.design_leads (updated_at desc);

alter table public.design_leads enable row level security;
revoke all on table public.design_leads from anon, authenticated;
grant select, delete on table public.design_leads to authenticated;

create policy "Team can read leads" on public.design_leads
  for select to authenticated using ((select public.is_platform_admin()));
create policy "Team can delete leads" on public.design_leads
  for delete to authenticated using ((select public.is_platform_admin()));

-- Previewing again with the same number updates the earlier details.
create or replace function public.save_design_lead(
  p_phone text, p_email text, p_pharmacy_name text, p_city text, p_state text, p_pincode text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- ponytail: one shared hourly cap; add a CAPTCHA if bots ever reach it.
  if (
    select count(*) from public.design_leads where updated_at > now() - interval '1 hour'
  ) >= 100 then
    raise exception 'We are receiving too many requests. Please try again in an hour.';
  end if;

  insert into public.design_leads (phone, email, pharmacy_name, city, state, pincode)
  values (p_phone, lower(trim(coalesce(p_email, ''))), trim(coalesce(p_pharmacy_name, '')),
    trim(coalesce(p_city, '')), trim(coalesce(p_state, '')),
    -- Half-typed PIN codes are dropped rather than losing the enquiry.
    case when p_pincode ~ '^[1-9][0-9]{5}$' then p_pincode else '' end)
  on conflict (phone) do update set
    email = excluded.email, pharmacy_name = excluded.pharmacy_name, city = excluded.city,
    state = excluded.state, pincode = excluded.pincode, updated_at = now();
end;
$$;
revoke all on function public.save_design_lead(text, text, text, text, text, text) from public;
grant execute on function public.save_design_lead(text, text, text, text, text, text) to anon, authenticated;
