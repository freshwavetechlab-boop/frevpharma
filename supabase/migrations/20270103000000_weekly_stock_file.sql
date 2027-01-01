-- Saves a weekly stock file in one transaction: rows with an id update that
-- medicine, the rest are added. Row level security still decides who may write.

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
         prescription_required = r.prescription_required,
         purchase_price = r.purchase_price,
         sale_price = r.sale_price
    from jsonb_to_recordset(p_rows) as r(
      id uuid, name text, generic_name text, manufacturer text, pack_size text,
      category text, status text, prescription_required boolean,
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
    prescription_required, purchase_price, sale_price, sort_order
  )
  select p_pharmacy_id, r.name, r.generic_name, r.manufacturer, r.pack_size,
         r.category, r.status, r.prescription_required, r.purchase_price,
         r.sale_price, r.sort_order
    from jsonb_to_recordset(p_rows) as r(
      id uuid, name text, generic_name text, manufacturer text, pack_size text,
      category text, status text, prescription_required boolean,
      purchase_price numeric, sale_price numeric, sort_order integer
    )
   where r.id is null;
end;
$$;

revoke all on function public.save_stock(uuid, jsonb) from public, anon;
grant execute on function public.save_stock(uuid, jsonb) to authenticated;

-- now() is fixed within a transaction, so a large file stamps the pharmacy
-- once instead of once per medicine.
create or replace function public.touch_pharmacy_stock_timestamp()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pharmacy_id uuid := case when tg_op = 'DELETE' then old.pharmacy_id else new.pharmacy_id end;
begin
  update public.pharmacies
     set stock_updated_at = now()
   where id = v_pharmacy_id
     and stock_updated_at is distinct from now();
  return null;
end;
$$;
