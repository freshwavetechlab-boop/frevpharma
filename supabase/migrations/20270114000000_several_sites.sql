-- One login can own several websites. Each has its own address, documents, stock
-- and payment. Adding one needs the owner to be logged in; a visitor who types
-- an email that already has a website is still refused.

drop index if exists public.pharmacies_one_per_owner_idx;
create index if not exists pharmacies_owner_idx on public.pharmacies (owner_id);
drop index if exists public.site_requests_one_site_per_email;
-- Still one registration at a time waiting for its first login.
create unique index if not exists site_requests_one_waiting_per_email
  on public.site_requests (email) where status <> 'declined' and pharmacy_id is null;

create or replace function public.register_site(
  p_slug text, p_pharmacy_name text, p_city text, p_state text, p_pincode text,
  p_address text, p_owner_name text, p_phone text, p_email text, p_design jsonb,
  p_accept_terms boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(trim(p_email));
  v_login_sent_at timestamptz;
  -- Someone adding a website to their own login, rather than a stranger typing
  -- an email address.
  v_signed_in boolean := exists (
    select 1 from auth.users
    where id = auth.uid() and lower(email) = v_email and email_confirmed_at is not null
  );
begin
  if p_accept_terms is not true then
    raise exception 'Please accept the terms to continue.';
  end if;

  -- One at a time, so two visitors can't both pass the checks.
  perform pg_advisory_xact_lock(hashtext('public.site_requests'));

  -- Nobody logged in, so let go of the address. The emailed link lasts a day.
  delete from public.site_requests
   where status = 'registered' and pharmacy_id is null
     and created_at < now() - interval '2 days';
  -- Registering again before the first login replaces the earlier details.
  delete from public.site_requests
   where status = 'registered' and pharmacy_id is null and email = v_email
  returning login_sent_at into v_login_sent_at;

  if v_signed_in then
    -- Unpaid websites hold their address, so one login can't collect them.
    if (
      select count(*) from public.pharmacies
      where owner_id = auth.uid() and activation <> 'approved'
    ) >= 3 then
      raise exception 'You have 3 websites that are not activated yet. Activate one before adding another.';
    end if;
  elsif public.owns_a_site(v_email) or exists (
    select 1 from public.site_requests where email = v_email and status <> 'declined'
  ) then
    raise exception 'This email already has a website. Log in to add another one.';
  end if;
  if not public.is_site_address_free(p_slug) then
    raise exception 'That website address is already taken. Please choose another.';
  end if;

  if (
    select count(*) from public.site_requests
    where status = 'registered' and pharmacy_id is null and phone = p_phone
  ) >= 3 then
    raise exception 'This phone number was used too many times. Check your email for the login we sent.';
  end if;
  -- ponytail: one shared hourly cap, matching the email limit; add a CAPTCHA if
  -- bots ever reach it.
  if (
    select count(*) from public.site_requests where created_at > now() - interval '1 hour'
  ) >= 30 then
    raise exception 'We are receiving too many requests. Please try again in an hour.';
  end if;

  insert into public.site_requests (
    slug, pharmacy_name, city, state, pincode, address, owner_name, phone, email,
    design, login_sent_at
  ) values (
    p_slug, trim(p_pharmacy_name), trim(coalesce(p_city, '')),
    trim(coalesce(p_state, '')), trim(coalesce(p_pincode, '')),
    trim(coalesce(p_address, '')), trim(p_owner_name), p_phone, v_email,
    coalesce(p_design, '{}'::jsonb), v_login_sent_at
  );
  if v_signed_in then perform public.claim_site(); end if;
exception
  when check_violation or not_null_violation then
    raise exception 'Please check your details and try again.';
end;
$$;

-- At login, or straight away for someone who is already logged in.
create or replace function public.claim_site()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_request public.site_requests;
begin
  select lower(email) into v_email from auth.users
   where id = v_uid and email_confirmed_at is not null;
  if v_email is null then return; end if;

  perform pg_advisory_xact_lock(hashtext('public.site_requests'));
  for v_request in
    select * from public.site_requests
     where email = v_email and (pharmacy_id is not null or status = 'registered')
     order by created_at for update
  loop
    if v_request.pharmacy_id is not null then
      -- If the earlier login was deleted, hand the same website back.
      update public.pharmacies set owner_id = v_uid
       where id = v_request.pharmacy_id and owner_id is null;
    else
      insert into public.pharmacies
        (owner_id, slug, name, address_line1, city, state, pincode, phone, design)
      values (
        v_uid, v_request.slug, v_request.pharmacy_name, v_request.address, v_request.city,
        v_request.state, v_request.pincode, v_request.phone, v_request.design
      )
      returning id into v_request.pharmacy_id;
      update public.site_requests set pharmacy_id = v_request.pharmacy_id
       where id = v_request.id;
    end if;
  end loop;
end;
$$;

-- The payment is for one website, so the owner says which.
drop function if exists public.request_activation(text, text);
create or replace function public.request_activation(
  p_pharmacy_id uuid, p_payment_ref text, p_payment_proof text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(p_payment_proof, '') = '' then
    raise exception 'Please upload your payment screenshot.';
  end if;
  update public.site_requests r
     set status = 'pending', payment_ref = trim(coalesce(p_payment_ref, '')),
         payment_proof = p_payment_proof
    from public.pharmacies p
   where p.id = p_pharmacy_id and p.id = r.pharmacy_id and p.owner_id = auth.uid()
     and r.status in ('registered', 'declined');
  if not found then
    raise exception 'Your payment was already sent. Reload the page to see its status.';
  end if;
exception
  when check_violation then
    raise exception 'Please check your details and try again.';
end;
$$;
revoke all on function public.request_activation(uuid, text, text) from public, anon;
grant execute on function public.request_activation(uuid, text, text) to authenticated;
