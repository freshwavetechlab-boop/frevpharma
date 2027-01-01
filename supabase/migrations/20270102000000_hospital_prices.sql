-- Pharmacies inside a hospital publish purchase and sale prices per pack.

alter table public.pharmacies
  add column if not exists in_hospital boolean not null default false;

alter table public.medicines
  add column if not exists purchase_price numeric(10, 2) check (purchase_price >= 0),
  add column if not exists sale_price numeric(10, 2) check (sale_price >= 0);

grant update (in_hospital) on table public.pharmacies to authenticated;
grant update (purchase_price, sale_price) on table public.medicines to authenticated;
