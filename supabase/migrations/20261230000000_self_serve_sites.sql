-- Self-serve sites: any signed-in user can create one pharmacy at /<slug> and
-- choose how it looks. Run after 20261229000000_init.sql.

-- Look of the public page. Shape is validated on read by parseDesign().
alter table public.pharmacies
  add column if not exists design jsonb not null default '{}'::jsonb;

alter table public.pharmacies drop constraint if exists pharmacies_design_allowed;
alter table public.pharmacies add constraint pharmacies_design_allowed
  check (jsonb_typeof(design) = 'object' and octet_length(design::text) <= 4000);

-- Reserved words mirror RESERVED_SLUGS in src/lib/design.ts.
alter table public.pharmacies drop constraint if exists pharmacies_slug_allowed;
alter table public.pharmacies add constraint pharmacies_slug_allowed
  check (
    char_length(slug) between 3 and 40
    and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    and slug not in (
      'about', 'account', 'admin', 'api', 'app', 'assets', 'auth', 'blog',
      'contact', 'dashboard', 'help', 'home', 'login', 'frevopharma', 'pricing',
      'privacy', 'public', 'settings', 'signin', 'signup', 'static', 'support',
      'terms', 'www'
    )
  );

grant update (design) on table public.pharmacies to authenticated;

-- With open sign-up, the first stranger to register would take over the shared
-- demo page, so the claim function goes away.
drop function if exists public.claim_demo_pharmacy();

-- The only way to create a pharmacy from the browser. The unique indexes on
-- slug and owner_id settle races.
create or replace function public.create_pharmacy(p_slug text, p_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Please sign in to create your site.';
  end if;

  if char_length(trim(coalesce(p_name, ''))) not between 1 and 120 then
    raise exception 'Enter a pharmacy name of up to 120 characters.';
  end if;

  if p_slug = 'demo' then
    raise exception 'This address is reserved. Please choose another.';
  end if;

  if exists (select 1 from public.pharmacies where owner_id = v_uid) then
    raise exception 'This account already has a site.';
  end if;

  insert into public.pharmacies (owner_id, slug, name)
  values (v_uid, p_slug, trim(p_name));
exception
  when unique_violation then
    raise exception 'That address is already taken. Please choose another.';
  when check_violation then
    raise exception 'That address cannot be used. Please choose another.';
end;
$$;

revoke all on function public.create_pharmacy(text, text) from public, anon;
grant execute on function public.create_pharmacy(text, text) to authenticated;
