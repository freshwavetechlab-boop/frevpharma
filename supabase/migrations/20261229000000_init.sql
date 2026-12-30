-- FrevoPharma initial schema
-- Single-pharmacy public information page: one pharmacy row, many medicines.
-- Run this in the Supabase SQL editor (or `supabase db reset`) before `seed.sql`.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.pharmacies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (char_length(trim(name)) > 0),
  licence_type text not null default 'Retail Sale Licence (20B/21B)',
  licence_number text not null default '',
  licence_holder text not null default '',
  licence_valid_until date,
  issuing_authority text not null default '',
  address_line1 text not null default '',
  address_line2 text not null default '',
  city text not null default '',
  state text not null default 'Uttar Pradesh',
  pincode text not null default '',
  phone text not null default '',
  pharmacist_name text not null default '',
  pharmacist_registration_number text not null default '',
  pharmacist_qualification text not null default '',
  pharmacist_photo_url text not null default '',
  is_published boolean not null default false,
  is_demo boolean not null default false,
  stock_updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One pharmacy per owner for this single-pharmacy build.
create unique index if not exists pharmacies_one_per_owner_idx
  on public.pharmacies (owner_id)
  where owner_id is not null;

create table if not exists public.medicines (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies (id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  generic_name text not null default '',
  manufacturer text not null default '',
  pack_size text not null default '',
  category text not null default 'Fever & Pain',
  status text not null default 'in_stock'
    check (status in ('in_stock', 'low_stock', 'out_of_stock')),
  prescription_required boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists medicines_pharmacy_sort_idx
  on public.medicines (pharmacy_id, sort_order, created_at);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists pharmacies_set_updated_at on public.pharmacies;
create trigger pharmacies_set_updated_at
  before update on public.pharmacies
  for each row execute function public.set_updated_at();

drop trigger if exists medicines_set_updated_at on public.medicines;
create trigger medicines_set_updated_at
  before update on public.medicines
  for each row execute function public.set_updated_at();

-- Any stock change refreshes the public "last updated" timestamp.
-- Security definer lets the timestamp update run without granting owners
-- direct update access to stock_updated_at.
create or replace function public.touch_pharmacy_stock_timestamp()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    update public.pharmacies
       set stock_updated_at = now()
     where id = old.pharmacy_id;
    return old;
  end if;

  update public.pharmacies
     set stock_updated_at = now()
   where id = new.pharmacy_id;
  return new;
end;
$$;

drop trigger if exists medicines_touch_pharmacy_stock on public.medicines;
create trigger medicines_touch_pharmacy_stock
  after insert or update or delete on public.medicines
  for each row execute function public.touch_pharmacy_stock_timestamp();

-- ---------------------------------------------------------------------------
-- First-login claim for the seeded, unclaimed demo pharmacy
-- ---------------------------------------------------------------------------

create or replace function public.claim_demo_pharmacy()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'You must be signed in to claim the demo pharmacy.';
  end if;

  -- One pharmacy per owner: never re-assign a row the owner already has.
  if exists (select 1 from public.pharmacies where owner_id = v_uid) then
    return;
  end if;

  update public.pharmacies
     set owner_id = v_uid
   where id = '00000000-0000-4000-8000-000000000001'
     and slug = 'demo'
     and owner_id is null
     and is_demo = true;
end;
$$;

revoke all on function public.claim_demo_pharmacy() from public;
grant execute on function public.claim_demo_pharmacy() to authenticated;

revoke all on function public.set_updated_at() from public;
revoke all on function public.touch_pharmacy_stock_timestamp() from public;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.pharmacies enable row level security;
alter table public.medicines enable row level security;

-- Pharmacies: anyone may read published pages; owners may read and update
-- only their own row. There is deliberately no client insert/delete policy.
drop policy if exists "Published pharmacies are publicly readable" on public.pharmacies;
create policy "Published pharmacies are publicly readable"
  on public.pharmacies
  for select
  to anon, authenticated
  using (is_published = true);

drop policy if exists "Owners can read their pharmacy" on public.pharmacies;
create policy "Owners can read their pharmacy"
  on public.pharmacies
  for select
  to authenticated
  using (owner_id = auth.uid());

drop policy if exists "Owners can update their pharmacy" on public.pharmacies;
create policy "Owners can update their pharmacy"
  on public.pharmacies
  for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- Medicines: publicly readable only when the pharmacy is published.
drop policy if exists "Medicines of published pharmacies are publicly readable" on public.medicines;
create policy "Medicines of published pharmacies are publicly readable"
  on public.medicines
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.pharmacies p
      where p.id = pharmacy_id
        and p.is_published = true
    )
  );

drop policy if exists "Owners can read their medicines" on public.medicines;
create policy "Owners can read their medicines"
  on public.medicines
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.pharmacies p
      where p.id = pharmacy_id
        and p.owner_id = auth.uid()
    )
  );

drop policy if exists "Owners can add medicines" on public.medicines;
create policy "Owners can add medicines"
  on public.medicines
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.pharmacies p
      where p.id = pharmacy_id
        and p.owner_id = auth.uid()
    )
  );

drop policy if exists "Owners can update their medicines" on public.medicines;
create policy "Owners can update their medicines"
  on public.medicines
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.pharmacies p
      where p.id = pharmacy_id
        and p.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.pharmacies p
      where p.id = pharmacy_id
        and p.owner_id = auth.uid()
    )
  );

drop policy if exists "Owners can delete their medicines" on public.medicines;
create policy "Owners can delete their medicines"
  on public.medicines
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.pharmacies p
      where p.id = pharmacy_id
        and p.owner_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- Table privileges
-- Column-level grants keep ownership, slug, demo flag and stock timestamp
-- out of direct browser writes. Triggers and RPCs handle those fields.
-- ---------------------------------------------------------------------------

revoke all on table public.pharmacies from anon, authenticated;
revoke all on table public.medicines from anon, authenticated;

grant select on table public.pharmacies to anon, authenticated;
grant select on table public.medicines to anon, authenticated;

grant update (
  name,
  licence_type,
  licence_number,
  licence_holder,
  licence_valid_until,
  issuing_authority,
  address_line1,
  address_line2,
  city,
  state,
  pincode,
  phone,
  pharmacist_name,
  pharmacist_registration_number,
  pharmacist_qualification,
  pharmacist_photo_url,
  is_published
) on table public.pharmacies to authenticated;

grant insert, delete on table public.medicines to authenticated;
grant update (
  name,
  generic_name,
  manufacturer,
  pack_size,
  category,
  status,
  prescription_required,
  sort_order
) on table public.medicines to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: public bucket for pharmacist photos
-- Files live under a folder named after the owner's auth user id.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'pharmacy-media',
  'pharmacy-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Pharmacy media is publicly readable" on storage.objects;
create policy "Pharmacy media is publicly readable"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'pharmacy-media');

drop policy if exists "Owners can upload pharmacy media" on storage.objects;
create policy "Owners can upload pharmacy media"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'pharmacy-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Owners can replace pharmacy media" on storage.objects;
create policy "Owners can replace pharmacy media"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'pharmacy-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'pharmacy-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Owners can delete pharmacy media" on storage.objects;
create policy "Owners can delete pharmacy media"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'pharmacy-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
