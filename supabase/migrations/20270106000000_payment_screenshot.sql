-- Visitors pay first and attach a screenshot to their request. Only the team
-- can read it, like the rest of the request.

alter table public.site_requests
  add column if not exists payment_proof text not null default ''
    check (
      payment_proof = ''
      or (
        char_length(payment_proof) <= 400000
        and payment_proof ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$'
      )
    );

-- Lets the form warn about a taken address before anyone pays for it.
create or replace function public.is_site_address_free(p_slug text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.pharmacies where slug = p_slug);
$$;
revoke all on function public.is_site_address_free(text) from public;
grant execute on function public.is_site_address_free(text) to anon, authenticated;

-- New parameters make a new function, so the old one has to go.
drop function if exists public.submit_site_request(text, text, text, text, text, text, text, text, text, jsonb, text, boolean);

create or replace function public.submit_site_request(
  p_slug text,
  p_pharmacy_name text,
  p_city text,
  p_state text,
  p_pincode text,
  p_address text,
  p_owner_name text,
  p_phone text,
  p_email text,
  p_design jsonb,
  p_payment_ref text,
  p_payment_proof text,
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

  if coalesce(p_payment_proof, '') = '' then
    raise exception 'Please upload your payment screenshot.';
  end if;

  if not public.is_site_address_free(p_slug) then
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
    slug, pharmacy_name, city, state, pincode, address, owner_name, phone, email, design, payment_ref,
    payment_proof
  ) values (
    p_slug, trim(p_pharmacy_name), trim(coalesce(p_city, '')),
    trim(coalesce(p_state, '')), trim(coalesce(p_pincode, '')),
    trim(coalesce(p_address, '')),
    trim(p_owner_name), p_phone, lower(trim(p_email)),
    coalesce(p_design, '{}'::jsonb), trim(coalesce(p_payment_ref, '')),
    p_payment_proof
  );
exception
  when check_violation or not_null_violation then
    raise exception 'Please check your details and try again.';
end;
$$;
revoke all on function public.submit_site_request(text, text, text, text, text, text, text, text, text, jsonb, text, text, boolean) from public;
grant execute on function public.submit_site_request(text, text, text, text, text, text, text, text, text, jsonb, text, text, boolean) to anon, authenticated;
