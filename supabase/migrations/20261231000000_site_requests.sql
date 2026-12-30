-- Visitors design a site and send a request; the FrevoPharma team approves it;
-- the owner then signs up with the same email and receives the site.
-- Also adds private licence copies and dated stock photos.
-- Run after 20261230000000_self_serve_sites.sql.

-- ---------------------------------------------------------------------------
-- Addresses
-- ---------------------------------------------------------------------------

-- Reserved words mirror RESERVED_SLUGS in src/lib/design.ts.
create or replace function public.is_allowed_slug(p_slug text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select char_length(p_slug) between 3 and 40
    and p_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    and p_slug not in (
      'about', 'account', 'admin', 'api', 'app', 'assets', 'auth', 'blog',
      'contact', 'dashboard', 'frevo', 'help', 'home', 'login', 'frevopharma',
      'preview', 'pricing', 'privacy', 'public', 'settings', 'signin',
      'signup', 'start', 'static', 'support', 'team', 'terms', 'www'
    );
$$;

alter table public.pharmacies drop constraint if exists pharmacies_slug_allowed;
alter table public.pharmacies add constraint pharmacies_slug_allowed
  check (public.is_allowed_slug(slug));

-- Sites now come only from an approved request.
drop function if exists public.create_pharmacy(text, text);

-- ---------------------------------------------------------------------------
-- Team members. Add one by hand in the SQL editor (see README).
-- ---------------------------------------------------------------------------

create table if not exists public.platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.platform_admins enable row level security;
revoke all on table public.platform_admins from anon, authenticated;

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.platform_admins where user_id = auth.uid()
  );
$$;
revoke all on function public.is_platform_admin() from public, anon;
grant execute on function public.is_platform_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- Pausing a site (unpaid, or an official complaint). Owners cannot undo it.
-- ---------------------------------------------------------------------------

alter table public.pharmacies
  add column if not exists paused boolean not null default false;

-- A visitor's logo travels inside the design as a small data: URL until the
-- owner uploads one to storage, so the limit is larger than before.
alter table public.pharmacies drop constraint if exists pharmacies_design_allowed;
alter table public.pharmacies add constraint pharmacies_design_allowed
  check (jsonb_typeof(design) = 'object' and octet_length(design::text) <= 300000);

drop policy if exists "Published pharmacies are publicly readable" on public.pharmacies;
create policy "Published pharmacies are publicly readable"
  on public.pharmacies for select to anon, authenticated
  using (is_published and not paused);

drop policy if exists "Team can read every pharmacy" on public.pharmacies;
create policy "Team can read every pharmacy"
  on public.pharmacies for select to authenticated
  using ((select public.is_platform_admin()));

drop policy if exists "Medicines of published pharmacies are publicly readable" on public.medicines;
create policy "Medicines of published pharmacies are publicly readable"
  on public.medicines for select to anon, authenticated
  using (
    exists (
      select 1 from public.pharmacies p
      where p.id = pharmacy_id and p.is_published and not p.paused
    )
  );

-- ---------------------------------------------------------------------------
-- Requests. An approved request doubles as the private customer record,
-- because every column of public.pharmacies can be read by the public.
-- ---------------------------------------------------------------------------

create table if not exists public.site_requests (
  id uuid primary key default gen_random_uuid(),
  slug text not null check (public.is_allowed_slug(slug) and slug <> 'demo'),
  pharmacy_name text not null check (char_length(trim(pharmacy_name)) between 1 and 120),
  city text not null default '' check (char_length(city) <= 80),
  owner_name text not null check (char_length(trim(owner_name)) between 1 and 120),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  email text not null check (
    char_length(email) <= 200
    and email = lower(email)
    and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  ),
  design jsonb not null default '{}'::jsonb check (
    jsonb_typeof(design) = 'object'
    and octet_length(design::text) <= 300000
    -- Strangers write this: never let it point the team's browser elsewhere.
    and (
      coalesce(design ->> 'logoUrl', '') = ''
      or design ->> 'logoUrl' ~ '^data:image/(png|jpeg|webp);base64,'
    )
  ),
  payment_ref text not null default '' check (char_length(payment_ref) <= 60),
  terms_accepted_at timestamptz not null default now(),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'declined')),
  pharmacy_id uuid unique references public.pharmacies (id),
  paid_until date,
  created_at timestamptz not null default now(),
  constraint approved_requests_have_a_site
    check ((status = 'approved') = (pharmacy_id is not null))
);

create index if not exists site_requests_created_idx
  on public.site_requests (created_at desc);
create index if not exists site_requests_email_idx
  on public.site_requests (email);

alter table public.site_requests enable row level security;
revoke all on table public.site_requests from anon, authenticated;
grant select, update (status, paid_until) on table public.site_requests to authenticated;

drop policy if exists "Team can read requests" on public.site_requests;
create policy "Team can read requests"
  on public.site_requests for select to authenticated
  using ((select public.is_platform_admin()));

drop policy if exists "Team can update requests" on public.site_requests;
create policy "Team can update requests"
  on public.site_requests for update to authenticated
  using ((select public.is_platform_admin()))
  with check ((select public.is_platform_admin()));

create or replace function public.submit_site_request(
  p_slug text,
  p_pharmacy_name text,
  p_city text,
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
    slug, pharmacy_name, city, owner_name, phone, email, design, payment_ref
  ) values (
    p_slug, trim(p_pharmacy_name), trim(coalesce(p_city, '')),
    trim(p_owner_name), p_phone, lower(trim(p_email)),
    coalesce(p_design, '{}'::jsonb), trim(coalesce(p_payment_ref, ''))
  );
exception
  when check_violation or not_null_violation then
    raise exception 'Please check your details and try again.';
end;
$$;
revoke all on function public.submit_site_request(text, text, text, text, text, text, jsonb, text, boolean) from public;
grant execute on function public.submit_site_request(text, text, text, text, text, text, jsonb, text, boolean) to anon, authenticated;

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

  insert into public.pharmacies (slug, name, city, phone, design)
  values (p_slug, v_request.pharmacy_name, v_request.city, v_request.phone, v_request.design)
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

create or replace function public.set_site_paused(p_pharmacy_id uuid, p_paused boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Only the FrevoPharma team can do this.';
  end if;
  update public.pharmacies set paused = p_paused where id = p_pharmacy_id;
end;
$$;
revoke all on function public.set_site_paused(uuid, boolean) from public, anon;
grant execute on function public.set_site_paused(uuid, boolean) to authenticated;

-- Hands an approved site to whoever proves they own the requested email.
-- Relies on "Confirm email" staying ON in Supabase Auth.
create or replace function public.claim_site()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
begin
  select lower(email) into v_email from auth.users
   where id = v_uid and email_confirmed_at is not null;
  if v_email is null
     or exists (select 1 from public.pharmacies where owner_id = v_uid) then
    return;
  end if;

  update public.pharmacies set owner_id = v_uid
   where owner_id is null
     and id = (
       select r.pharmacy_id
         from public.site_requests r
         join public.pharmacies p on p.id = r.pharmacy_id
        where r.email = v_email and r.status = 'approved' and p.owner_id is null
        order by r.created_at
        limit 1
     );
end;
$$;
revoke all on function public.claim_site() from public, anon;
grant execute on function public.claim_site() to authenticated;

-- ---------------------------------------------------------------------------
-- Licence copies and dated stock photos. Private unless the owner chooses to
-- show a licence on their site; stock photos are never public.
-- ---------------------------------------------------------------------------

create table if not exists public.pharmacy_files (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies (id) on delete cascade,
  kind text not null check (kind in ('licence', 'stock')),
  label text not null default '' check (char_length(label) <= 120),
  taken_on date not null default current_date,
  path text not null unique,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  constraint only_licences_are_public check (kind = 'licence' or not is_public)
);

create index if not exists pharmacy_files_list_idx
  on public.pharmacy_files (pharmacy_id, kind, taken_on desc);

alter table public.pharmacy_files enable row level security;
revoke all on table public.pharmacy_files from anon, authenticated;
grant select on table public.pharmacy_files to anon, authenticated;
grant insert (pharmacy_id, kind, label, taken_on, path, is_public), delete, update (is_public)
  on table public.pharmacy_files to authenticated;

drop policy if exists "Shown licences are publicly readable" on public.pharmacy_files;
create policy "Shown licences are publicly readable"
  on public.pharmacy_files for select to anon, authenticated
  using (
    is_public
    and exists (
      select 1 from public.pharmacies p
      where p.id = pharmacy_id and p.is_published and not p.paused
    )
  );

drop policy if exists "Owners manage their files" on public.pharmacy_files;
create policy "Owners manage their files"
  on public.pharmacy_files for all to authenticated
  using (
    exists (
      select 1 from public.pharmacies p
      where p.id = pharmacy_id and p.owner_id = (select auth.uid())
    )
  )
  with check (
    split_part(path, '/', 1) = (select auth.uid())::text
    and exists (
      select 1 from public.pharmacies p
      where p.id = pharmacy_id and p.owner_id = (select auth.uid())
    )
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'pharmacy-files', 'pharmacy-files', false, 10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Pharmacy files are readable by owner or when shown" on storage.objects;
create policy "Pharmacy files are readable by owner or when shown"
  on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'pharmacy-files'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or exists (
        select 1 from public.pharmacy_files f
        where f.path = storage.objects.name and f.is_public
      )
    )
  );

drop policy if exists "Owners can upload pharmacy files" on storage.objects;
create policy "Owners can upload pharmacy files"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'pharmacy-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.pharmacies p where p.owner_id = (select auth.uid()))
  );

drop policy if exists "Owners can delete pharmacy files" on storage.objects;
create policy "Owners can delete pharmacy files"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'pharmacy-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
