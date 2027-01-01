-- Registering and paying are now two steps:
--   registered: "Make it yours" was sent; the login is emailed straight away
--   pending:    the owner paid from their dashboard; the team checks it
--   approved:   the payment is confirmed and the website can be public
--   declined:   the payment was not confirmed; the owner can send it again

alter table public.pharmacies add column if not exists activation text;
update public.pharmacies set activation = 'approved' where activation is null;
alter table public.pharmacies
  alter column activation set default 'registered',
  alter column activation set not null,
  add constraint pharmacies_activation_known
    check (activation in ('registered', 'pending', 'approved', 'declined')),
  -- Every public read already needs is_published, so this covers them all.
  add constraint public_sites_are_activated
    check (not is_published or activation = 'approved');
-- Readable, but only the functions below can change it.
grant select (activation) on public.pharmacies to anon, authenticated;

alter table public.site_requests
  add column if not exists login_sent_at timestamptz,
  drop constraint approved_requests_have_a_site,
  drop constraint site_requests_status_check;
-- Requests sent under the old order have no website or login yet.
update public.site_requests set status = 'registered' where status = 'pending';
alter table public.site_requests
  alter column status set default 'registered',
  add constraint site_requests_status_check
    check (status in ('registered', 'pending', 'approved', 'declined')),
  add constraint paid_requests_have_a_site
    check (status in ('registered', 'declined') or pharmacy_id is not null);

drop index if exists public.site_requests_one_pending_per_address;
create unique index if not exists site_requests_one_per_address
  on public.site_requests (slug) where status <> 'declined';
drop index if exists public.site_requests_one_site_per_email;
create unique index site_requests_one_site_per_email
  on public.site_requests (email) where status <> 'declined';

-- The request holds the address now, so nothing needs reserving.
drop function if exists public.submit_site_request(
  text, text, text, text, text, text, text, text, text, jsonb, text, text, boolean, uuid);
drop function if exists public.reserve_site(text, text, uuid);
drop function if exists public.approve_site_request(uuid, text);
drop table if exists public.site_holds;

create or replace function public.is_site_address_free(p_slug text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.pharmacies where slug = p_slug)
    and not exists (
      select 1 from public.site_requests where slug = p_slug and status <> 'declined'
    );
$$;

-- Step 1, from the public designer.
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

  if public.owns_a_site(v_email) or exists (
    select 1 from public.site_requests where email = v_email and status <> 'declined'
  ) then
    raise exception 'This email already has a website. Please log in instead.';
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
exception
  when check_violation or not_null_violation then
    raise exception 'Please check your details and try again.';
end;
$$;

-- Step 2, at login: whoever confirmed the email gets its website.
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
  if v_email is null
     or exists (select 1 from public.pharmacies where owner_id = v_uid) then
    return;
  end if;

  perform pg_advisory_xact_lock(hashtext('public.site_requests'));
  select * into v_request from public.site_requests
   where email = v_email and (pharmacy_id is not null or status = 'registered')
   order by created_at desc limit 1 for update;
  if not found then return; end if;

  if v_request.pharmacy_id is not null then
    -- The earlier login was deleted; hand the same website back.
    update public.pharmacies set owner_id = v_uid
     where id = v_request.pharmacy_id and owner_id is null;
    return;
  end if;

  insert into public.pharmacies
    (owner_id, slug, name, address_line1, city, state, pincode, phone, design)
  values (
    v_uid, v_request.slug, v_request.pharmacy_name, v_request.address, v_request.city,
    v_request.state, v_request.pincode, v_request.phone, v_request.design
  )
  returning id into v_request.pharmacy_id;
  update public.site_requests set pharmacy_id = v_request.pharmacy_id where id = v_request.id;
end;
$$;

-- Step 3, from the owner's dashboard.
create or replace function public.request_activation(p_payment_ref text, p_payment_proof text)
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
   where p.id = r.pharmacy_id and p.owner_id = auth.uid()
     and r.status in ('registered', 'declined');
  if not found then
    raise exception 'Your payment was already sent. Reload the page to see its status.';
  end if;
exception
  when check_violation then
    raise exception 'Please check your details and try again.';
end;
$$;

-- Step 4, from the team page. The website goes live at once.
create or replace function public.approve_site_request(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pharmacy_id uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'Only the FrevoPharma team can do this.';
  end if;
  update public.site_requests set status = 'approved'
   where id = p_id and status = 'pending'
  returning pharmacy_id into v_pharmacy_id;
  if not found then
    raise exception 'This request is already approved or no longer exists.';
  end if;
  update public.pharmacies set is_published = true where id = v_pharmacy_id;
end;
$$;

-- The owner sees the status on their website; only the team reads requests.
create or replace function public.copy_activation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.pharmacies set activation = new.status where id = new.pharmacy_id;
  return null;
end;
$$;
drop trigger if exists site_requests_copy_activation on public.site_requests;
create trigger site_requests_copy_activation
  after update of status on public.site_requests
  for each row execute function public.copy_activation();

revoke all on function public.register_site(
  text, text, text, text, text, text, text, text, text, jsonb, boolean) from public;
revoke all on function public.request_activation(text, text) from public, anon;
revoke all on function public.approve_site_request(uuid) from public, anon;
revoke all on function public.copy_activation() from public, anon, authenticated;
grant execute on function public.register_site(
  text, text, text, text, text, text, text, text, text, jsonb, boolean) to anon, authenticated;
grant execute on function public.request_activation(text, text) to authenticated;
grant execute on function public.approve_site_request(uuid) to authenticated;
