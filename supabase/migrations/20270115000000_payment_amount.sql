-- The owner types how much they paid, so the team can match it to the account.

alter table public.site_requests
  add column if not exists payment_amount numeric(10, 2)
    check (payment_amount > 0);

-- The amount is optional here, so a page opened before the update still works.
drop function if exists public.request_activation(uuid, text, text);
create or replace function public.request_activation(
  p_pharmacy_id uuid, p_payment_ref text, p_payment_proof text,
  p_payment_amount numeric default null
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
         payment_proof = p_payment_proof, payment_amount = p_payment_amount
    from public.pharmacies p
   where p.id = p_pharmacy_id and p.id = r.pharmacy_id and p.owner_id = auth.uid()
     and r.status in ('registered', 'declined');
  if not found then
    raise exception 'Your payment was already sent. Reload the page to see its status.';
  end if;
exception
  when check_violation or numeric_value_out_of_range then
    raise exception 'Please check your details and try again.';
end;
$$;
revoke all on function public.request_activation(uuid, text, text, numeric) from public, anon;
grant execute on function public.request_activation(uuid, text, text, numeric) to authenticated;
