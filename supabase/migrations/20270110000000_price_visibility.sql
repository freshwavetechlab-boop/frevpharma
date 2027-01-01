-- Backfill once, preserving the previous public display. New shops opt in.
alter table public.pharmacies
  add column show_purchase_price boolean not null default false,
  add column show_sale_price boolean not null default false;

update public.pharmacies set show_purchase_price = true, show_sale_price = true
where in_hospital;

grant update (show_purchase_price, show_sale_price) on public.pharmacies to authenticated;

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
         case when p.show_purchase_price or p.owner_id = (select auth.uid()) then m.purchase_price end,
         case when p.show_sale_price or p.owner_id = (select auth.uid()) then m.sale_price end,
         m.sort_order, m.created_at
    from public.medicines m
    join public.pharmacies p on p.id = m.pharmacy_id
   where p.id = p_pharmacy_id
     and ((p.is_published and not p.paused) or p.owner_id = (select auth.uid()));
$$;
revoke all on function public.list_medicines(uuid) from public;
grant execute on function public.list_medicines(uuid) to anon, authenticated;
