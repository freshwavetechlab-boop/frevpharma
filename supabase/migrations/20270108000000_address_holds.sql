-- Nobody pays for an address or an email that can't be approved:
--   * an address is held for one visitor before they see the payment QR
--   * one email can have one website, checked before payment and at approval

-- The token is a secret kept in the visitor's browser.
create table if not exists public.site_holds (
  slug text primary key check (public.is_allowed_slug(slug) and slug <> 'demo'),
  token uuid not null unique,
  expires_at timestamptz not null
);
alter table public.site_holds enable row level security;
revoke all on table public.site_holds from anon, authenticated;

-- Settle any race the functions below could miss.
create unique index if not exists site_requests_one_pending_per_address
  on public.site_requests (slug) where status = 'pending';
create unique index if not exists site_requests_one_site_per_email
  on public.site_requests (email) where status in ('pending', 'approved');

create or replace function public.is_site_address_free(p_slug text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.pharmacies where slug = p_slug)
    and not exists (
      select 1 from public.site_requests where slug = p_slug and status = 'pending'
    );
$$;

create or replace function public.owns_a_site(p_email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.pharmacies p
    join auth.users u on u.id = p.owner_id
    where lower(u.email) = lower(trim(p_email))
  );
$$;
revoke all on function public.owns_a_site(text) from public, anon, authenticated;

-- Called before payment, and again when the request is sent. A visitor whose
-- hold ran out keeps the address unless someone else has taken it since.
create or replace function public.reserve_site(p_slug text, p_email text, p_token uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- One at a time, so two visitors can't both pass the checks.
  perform pg_advisory_xact_lock(hashtext('public.site_holds'));

  if not public.is_site_address_free(p_slug) then
    raise exception 'That website address is already taken. Please choose another.';
  end if;

  if public.owns_a_site(p_email) or exists (
    select 1 from public.site_requests
    where email = lower(trim(p_email)) and status in ('pending', 'approved')
  ) then
    raise exception 'This email already has a website or a request with us. Each email can have one website.';
  end if;

  delete from public.site_holds
   where expires_at < now() or (token = p_token and slug <> p_slug);

  -- ponytail: one shared cap; add a CAPTCHA if bots ever hold addresses.
  if (select count(*) from public.site_holds) >= 300 then
    raise exception 'We are receiving too many requests. Please try again in an hour.';
  end if;

  insert into public.site_holds as h (slug, token, expires_at)
  values (p_slug, p_token, now() + interval '2 hours')
  on conflict (slug) do update set expires_at = excluded.expires_at
    where h.token = excluded.token;
  if not found then
    raise exception 'Someone else is paying for that website address right now. Please choose another.';
  end if;
exception
  when check_violation or not_null_violation then
    raise exception 'Please check your details and try again.';
end;
$$;
revoke all on function public.reserve_site(text, text, uuid) from public;
grant execute on function public.reserve_site(text, text, uuid) to anon, authenticated;

-- A new parameter makes a new function, so the old one has to go.
drop function if exists public.submit_site_request(text, text, text, text, text, text, text, text, text, jsonb, text, text, boolean);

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
  p_accept_terms boolean,
  p_token uuid default null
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

  perform public.reserve_site(p_slug, p_email, coalesce(p_token, gen_random_uuid()));

  if (
    select count(*) from public.site_requests
    where status = 'pending' and phone = p_phone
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

  -- The pending request holds the address from here on.
  delete from public.site_holds where slug = p_slug;
exception
  when check_violation or not_null_violation then
    raise exception 'Please check your details and try again.';
end;
$$;
revoke all on function public.submit_site_request(text, text, text, text, text, text, text, text, text, jsonb, text, text, boolean, uuid) from public;
grant execute on function public.submit_site_request(text, text, text, text, text, text, text, text, text, jsonb, text, text, boolean, uuid) to anon, authenticated;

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

  perform pg_advisory_xact_lock(hashtext('public.site_holds'));

  select * into v_request from public.site_requests where id = p_id for update;
  if not found or v_request.status <> 'pending' then
    raise exception 'This request is already approved or no longer exists.';
  end if;

  if public.owns_a_site(v_request.email) then
    raise exception 'This email already owns a website, so it could not log in to a second one. Ask the owner to send a new request with another email.';
  end if;

  if exists (
    select 1 from public.site_requests
    where slug = p_slug and status = 'pending' and id <> p_id
  ) or exists (
    select 1 from public.site_holds where slug = p_slug and expires_at >= now()
  ) then
    raise exception 'That website address is reserved for another customer. Choose another.';
  end if;

  insert into public.pharmacies (slug, name, address_line1, city, state, pincode, phone, design)
  values (
    p_slug, v_request.pharmacy_name, v_request.address, v_request.city, v_request.state,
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

-- The public stock list. Purchase and sale prices are blank unless the
-- pharmacy is in a hospital or the reader owns it.
create or replace function public.list_medicines(p_pharmacy_id uuid)
returns table (
  id uuid, name text, generic_name text, manufacturer text, pack_size text,
  category text, status text, quantity numeric, prescription_required boolean,
  purchase_price numeric, sale_price numeric, sort_order integer,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select m.id, m.name, m.generic_name, m.manufacturer, m.pack_size, m.category,
         m.status, m.quantity, m.prescription_required,
         case when p.in_hospital or p.owner_id = (select auth.uid()) then m.purchase_price end,
         case when p.in_hospital or p.owner_id = (select auth.uid()) then m.sale_price end,
         m.sort_order, m.created_at
    from public.medicines m
    join public.pharmacies p on p.id = m.pharmacy_id
   where p.id = p_pharmacy_id
     and ((p.is_published and not p.paused) or p.owner_id = (select auth.uid()));
$$;
revoke all on function public.list_medicines(uuid) from public;
grant execute on function public.list_medicines(uuid) to anon, authenticated;
