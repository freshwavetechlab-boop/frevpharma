-- Prices can only be read through list_medicines(). Deploy the app version
-- that uses it before running this.

revoke select on table public.medicines from anon, authenticated;
grant select (
  id, pharmacy_id, name, generic_name, manufacturer, pack_size, category,
  status, quantity, prescription_required, sort_order, created_at, updated_at
) on table public.medicines to anon, authenticated;
