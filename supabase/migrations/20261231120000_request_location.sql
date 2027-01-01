-- State and PIN code come from the pharmacy; no state is assumed any more.

alter table public.pharmacies alter column state set default '';

alter table public.site_requests
  add column if not exists state text not null default ''
    check (char_length(state) <= 80),
  add column if not exists pincode text not null default ''
    check (pincode ~ '^([1-9][0-9]{5})?$');

-- New parameters make a new function, so the old one has to go.
drop function if exists public.submit_site_request(text, text, text, text, text, text, jsonb, text, boolean);

create or replace function public.submit_site_request(
  p_slug text,
  p_pharmacy_name text,
  p_city text,
  p_state text,
  p_pincode text,
  p_owner_name text,
  p_phone text,
  p_email text,
  p_design jsonb,
  p_payment_ref text,
  p_accept_terms boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_accept_terms is not true then
    raise exception 'Please accept the terms to continue.';
  end if;

  if exists (select 1 from public.pharmacies where slug = p_slug) then
    raise exception 'That website address is already taken. Please choose another.';
  end if;

  if (
    select count(*) from public.site_requests
    where status = 'pending' and (email = lower(trim(p_email)) or phone = p_phone)
  ) >= 3 then
    raise exception 'We already have your request. Our team will contact you soon.';
  end if;

  -- ponytail: one shared hourly cap; add a CAPTCHA if bots ever reach it.
  if (
    select count(*) from public.site_requests
    where created_at > now() - interval '1 hour'
  ) >= 100 then
    raise exception 'We are receiving too many requests. Please try again in an hour.';
  end if;

  insert into public.site_requests (
    slug, pharmacy_name, city, state, pincode, owner_name, phone, email, design, payment_ref
  ) values (
    p_slug, trim(p_pharmacy_name), trim(coalesce(p_city, '')),
    trim(coalesce(p_state, '')), trim(coalesce(p_pincode, '')),
    trim(p_owner_name), p_phone, lower(trim(p_email)),
    coalesce(p_design, '{}'::jsonb), trim(coalesce(p_payment_ref, ''))
  );
exception
  when check_violation or not_null_violation then
    raise exception 'Please check your details and try again.';
end;
$$;
revoke all on function public.submit_site_request(text, text, text, text, text, text, text, text, jsonb, text, boolean) from public;
grant execute on function public.submit_site_request(text, text, text, text, text, text, text, text, jsonb, text, boolean) to anon, authenticated;

create or replace function public.approve_site_request(p_id uuid, p_slug text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.site_requests;
  v_pharmacy_id uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'Only the FrevoPharma team can do this.';
  end if;

  select * into v_request from public.site_requests where id = p_id for update;
  if not found or v_request.status = 'approved' then
    raise exception 'This request is already approved or no longer exists.';
  end if;

  insert into public.pharmacies (slug, name, city, state, pincode, phone, design)
  values (
    p_slug, v_request.pharmacy_name, v_request.city, v_request.state,
    v_request.pincode, v_request.phone, v_request.design
  )
  returning id into v_pharmacy_id;

  update public.site_requests
     set status = 'approved', slug = p_slug, pharmacy_id = v_pharmacy_id
   where id = p_id;
exception
  when unique_violation then
    raise exception 'That website address is already taken. Choose another.';
  when check_violation then
    raise exception 'That website address cannot be used. Choose another.';
end;
$$;
revoke all on function public.approve_site_request(uuid, text) from public, anon;
grant execute on function public.approve_site_request(uuid, text) to authenticated;
