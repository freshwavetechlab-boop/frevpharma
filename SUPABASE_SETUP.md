# FrevoPharma: Supabase setup instructions

These are for whoever sets up the backend (Skydive). The website code is
finished; do not change it. You need this repository, mainly the `supabase/`
folder.

## Rules

- Create a **new** project. Do not touch any other project in the account.
- Run the SQL files exactly as they are. If one fails, stop and report the error.
- Never put the `service_role` / secret key in the website, in a
  `NEXT_PUBLIC_*` variable, in git or in chat. The site does not need it.
- Do not upgrade to a paid plan or buy add-ons without the owner's approval.

## On hold for now

The owner will provide these later. Do not wait for them or make up values:

- **UPI ID and price:** leave both variables empty. The payment popup then shows a sample QR that cannot take money.
- **Domain:** use `http://localhost:3000` for the Site URL and `NEXT_PUBLIC_SITE_URL`.
- **Email service:** skip custom SMTP. Supabase's built-in email only reaches
  members of the Supabase organization, a few messages an hour, so test sign-ups
  with those addresses. Keep "Confirm email" on.
- **Team emails:** skip step 5, and the parts of step 6 that need a team member
  (2 to 8). Do step 6.1 now and the rest once the owner approves an email.

Do not open the site to real customers until all four are done.

## 1. Create the project

- Name: `FrevoPharma`
- Region: Mumbai (`ap-south-1`). This cannot be changed later.
- Plan: Free, for now
- Keep the database password in a password manager.

## 2. Run the SQL

Run these in the SQL Editor, one at a time, in this order:

1. `supabase/migrations/20261229000000_init.sql`
2. `supabase/migrations/20261230000000_self_serve_sites.sql`
3. `supabase/migrations/20261231000000_site_requests.sql`
4. `supabase/migrations/20261231120000_request_location.sql`
5. `supabase/migrations/20270101000000_retail_licence_forms.sql`
6. `supabase/migrations/20270102000000_hospital_prices.sql`
7. `supabase/migrations/20270103000000_weekly_stock_file.sql`
8. `supabase/migrations/20270104000000_document_types.sql`
9. `supabase/migrations/20270105000000_request_address.sql`
10. `supabase/migrations/20270106000000_payment_screenshot.sql`
11. `supabase/migrations/20270107000000_stock_quantity.sql`
12. `supabase/migrations/20270108000000_address_holds.sql`
13. `supabase/migrations/20270109000000_private_prices.sql`
14. `supabase/migrations/20270110000000_price_visibility.sql`
15. `supabase/migrations/20270111000000_team_emails.sql`
16. `supabase/seed.sql` (the sample pharmacy shown at `/demo`)

The files create the storage buckets and access rules too. Do not add them by hand.

Check the result:

```sql
-- Expect 7 rows, all with rowsecurity = true:
-- medicines, pharmacies, pharmacy_files, platform_admins, site_requests, site_holds,
-- platform_admin_emails
select tablename, rowsecurity from pg_tables where schemaname = 'public' order by 1;

-- Expect pharmacy-files = false and pharmacy-media = true
select id, public from storage.buckets order by 1;

-- Expect 1 row: demo, 28
select p.slug, count(*) from public.pharmacies p
join public.medicines m on m.pharmacy_id = p.id group by 1;
```

Then run the Security Advisor. Two kinds of notice are intended: `platform_admins`
has RLS with no policy (nobody may read it directly), and some `security definer`
functions can be called by visitors or signed-in users (they check access
themselves). Report anything else.

## 3. Login settings (Authentication)

- Email provider: **on**. New user sign-ups: **allowed**.
- **Confirm email: must stay on.** An approved website is given to whoever
  confirms the requested email. With this off, anyone could take over a
  customer's website.
- Site URL: the live website address (`http://localhost:3000` while testing).
- Custom SMTP: connect an email service such as Resend or Brevo, with sender name
  `FrevoPharma`. Supabase's built-in email is for testing only and will not reach
  real pharmacy owners.

## 4. Connect the website

Set these in `.env.local` on a computer, and in the hosting provider's settings
for the live site. Restart or redeploy afterwards: they are read at build time.

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable or anon key>
NEXT_PUBLIC_SITE_URL=<live website address, no slash at the end>
NEXT_PUBLIC_UPI_ID=<company UPI ID, from the owner>
NEXT_PUBLIC_SITE_PRICE=<price in rupees, digits only, from the owner>
```

Without a UPI ID the payment popup shows a sample QR that cannot take money. A screenshot is still required.

## 5. Give the team access

Each team member signs up at `/signup` with their own email and confirms it. Then
run this once per person, only for emails the owner has approved:

```sql
insert into public.platform_admins (user_id)
select id from auth.users
where email = 'person@example.com' and email_confirmed_at is not null
on conflict do nothing;
```

It must report 1 row added.

## 6. Test before handing over

1. Signed out, open `/team`: it must ask for a login, and "Demo mode" must not
   appear anywhere on the site.
2. In a private window, design a site at `/start` and send the request, using an
   email you can open that is not a team member's.
3. Sign in at `/team` as a team member. The request appears; approve it.
4. Sign up at `/signup` with the email from step 2, confirm it, then sign in.
   The dashboard shows that pharmacy.
5. Upload a licence copy and a stock photo, fill in the profile and publish.
6. Signed out, open the pharmacy's address. The licence shows on the
   page, and disappears if "Show on my website" is unticked. The stock photo must never show.
7. Pause the site from `/team`. Signed out, the address says it isn't available.
8. Sign in as the pharmacy owner and open `/team`: no requests may be visible.

Remove the test pharmacy, request, files and login afterwards.

## 7. Report back

- Project URL and publishable/anon key (both are safe to share; no other key is)
- Results of the checks in steps 2 and 6, and any unexpected Security Advisor notice
- Which email service is connected

## Before the first paying customer

The Free plan pauses inactive projects and has no automatic backups. Ask the owner
to approve a paid plan first.
