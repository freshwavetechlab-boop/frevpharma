-- Stock is either in stock or out of stock, with an optional number of packs.

update public.medicines set status = 'in_stock' where status = 'low_stock';

alter table public.medicines
  drop constraint if exists medicines_status_check,
  add constraint medicines_status_check check (status in ('in_stock', 'out_of_stock')),
  add column if not exists quantity numeric(10, 2) check (quantity > 0),
  add constraint medicines_quantity_in_stock check (status = 'in_stock' or quantity is null);

grant update (quantity) on table public.medicines to authenticated;

create or replace function public.save_stock(p_pharmacy_id uuid, p_rows jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_expected integer;
  v_updated integer;
begin
  select count(*) into v_expected
    from jsonb_array_elements(p_rows) as r
   where r ->> 'id' is not null;

  update public.medicines m
     set name = r.name,
         generic_name = r.generic_name,
         manufacturer = r.manufacturer,
         pack_size = r.pack_size,
         category = r.category,
         status = r.status,
         quantity = r.quantity,
         prescription_required = r.prescription_required,
         purchase_price = r.purchase_price,
         sale_price = r.sale_price
    from jsonb_to_recordset(p_rows) as r(
      id uuid, name text, generic_name text, manufacturer text, pack_size text,
      category text, status text, quantity numeric, prescription_required boolean,
      purchase_price numeric, sale_price numeric
    )
   where m.id = r.id
     and m.pharmacy_id = p_pharmacy_id;
  get diagnostics v_updated = row_count;

  if v_updated <> v_expected then
    raise exception 'Your stock list changed while the file was open. Reload the page and upload it again.';
  end if;

  insert into public.medicines (
    pharmacy_id, name, generic_name, manufacturer, pack_size, category, status,
    quantity, prescription_required, purchase_price, sale_price, sort_order
  )
  select p_pharmacy_id, r.name, r.generic_name, r.manufacturer, r.pack_size,
         r.category, r.status, r.quantity, r.prescription_required, r.purchase_price,
         r.sale_price, r.sort_order
    from jsonb_to_recordset(p_rows) as r(
      id uuid, name text, generic_name text, manufacturer text, pack_size text,
      category text, status text, quantity numeric, prescription_required boolean,
      purchase_price numeric, sale_price numeric, sort_order integer
    )
   where r.id is null;
end;
$$;
