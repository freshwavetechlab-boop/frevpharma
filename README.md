# FrevPharma

Websites for retail pharmacies in India, sold by Frevo Technologies.

1. A visitor designs a site at `/start` without an account and sees a preview.
2. "Make it yours" takes their details and emails them a login straight away.
3. The owner logs in and presses **Activate website** whenever they like. That
   opens the company's payment QR code; they upload the payment screenshot.
   Licences, pharmacist and stock can be added before or after.
4. The team checks the payment at `/team` and approves it. The website
   then goes live at an address such as `your-domain.com/sharma-medical`. Owners
   are told this takes up to 2 hours during working hours.

Owners are responsible for their own content; the team does not verify it (see
`/terms`). Every page has an English / Hindi switch; new text goes
through `t("…")` and needs a line in `src/lib/hindi.ts` (`npm test` checks).

Each public page shows the pharmacy's name, drug licence details, registered
pharmacist (name, registration number, photo) and a weekly-updated medicine
availability list, with a ready-to-print QR poster for the billing counter.
Customers can check whether a medicine is in stock before visiting — **nothing
is sold, ordered, paid for or delivered online**.

> **Independent demo project.** FrevPharma is not affiliated with, approved by
> or endorsed by any State Drugs Controller or government body. It does
> not claim statutory legal compliance. The bundled pharmacy, licence numbers,
> registration numbers, phone number and stock statuses are **placeholder
> sample data** and are labelled as such in the interface. Replace them with
> verified details, and check your own legal / privacy obligations, before any
> real-world use.

---

## What is included

| Area | Route | Highlights |
| --- | --- | --- |
| Landing page | `/` | What FrevPharma is, links to the designer and the example site |
| Designer | `/start` | No account: name, colours, logo, live preview, full preview, "Make it yours" popup that takes the owner's details and emails their login |
| Team | `/team` | Check payments, approve or decline, email the login link, record "paid until", pause a site |
| Terms | `/terms` | The company's terms, in `src/lib/terms.ts` |
| Owner sign-up | `/signup` | Email + password; the email must match a registration |
| Licences and photos | `/<slug>/admin/records` | Licences and documents (shown on the site, can be hidden) and private stock photos by date and week |
| Pharmacy site | `/<slug>` | One per pharmacy: owner's colours, logo and layout, licence, pharmacist, searchable stock, uploaded licences and documents, EN/HI switch. `/demo` is the sample |
| Login | `/admin` | Email + password sign-in, then opens the owner's own dashboard; demo credentials pre-filled in demo mode |
| Website design | `/<slug>/admin/design` | Colour, background, logo, tagline and section layout with a live preview |
| Overview | `/<slug>/admin` | Publication status, stock counts, last-updated freshness, top action links |
| Stock manager | `/<slug>/admin/stock` | Add / edit / delete medicines, search + status/category filters, weekly update from Excel or CSV with preview |
| Pharmacy profile | `/<slug>/admin/profile` | Edit name, licence, address, phone, pharmacist details, photo upload, publish / unpublish toggle, inline validation |
| QR poster | `/<slug>/admin/qr` | Live A4 poster preview, Print (A4), Download PNG (1200 × 1600), Copy link, Open public page |

An owner can open only their own site's dashboard. Any other `/<slug>/admin`
shows "This isn't your website", and row level security blocks the data.

The app runs in one of two modes, chosen automatically at build/run time:

- **Demo mode** (default, no configuration): everything is stored in the
  browser's `localStorage`, so it runs immediately with no backend.
- **Supabase mode**: set the Supabase env vars compiled into the client, run the
  bundled SQL, and data + owner auth come from your Supabase project.

---

## Requirements

- Node.js 20.9 or newer (required by Next.js 16)
- npm
- A Supabase project (only for Supabase mode)

## Quick start (demo mode)

```bash
npm install
npm run dev
```

Open <http://localhost:3000>, choose **Design your website** and register, sign up
with the same email, activate the site, then approve it at
<http://localhost:3000/team>. Or use
<http://localhost:3000/demo/admin> to manage the sample pharmacy at `/demo`.

**Demo owner credentials**

- Email: `owner@demo.frevopharma.in`
- Password: `demo1234`

Demo mode notes:

- The demo pharmacy is **Sharma Medical Store (Demo)**, Lucknow, with 28 sample
  medicines. Every licence, registration and contact value is a placeholder.
  Sample brand names are real-world products, but the stock statuses are
  illustrative only.
- Requests, approvals and photos stay in that browser. Nothing reaches the team,
  `/team` is open to anyone, and only one site is held at a time. Use
  Supabase mode before showing the "Make it yours" form to real customers.
- Demo sign-up does not store the password; use `/signup` again to get back in.
- Email and password are checked entirely in the browser and are not real
  security. Anyone with access to the browser profile can read the demo data.
- Data lives in `localStorage` under `frevopharma_demo_pharmacy_v1` (data),
  `frevopharma_demo_auth_v1` (demo session) and `frevopharma_language_v1`
  (language). Use **Reset demo data** in the dashboard (sidebar, or the reset
  icon in the mobile top bar) to restore the seed.
- Leaving both Supabase variables empty keeps the app in demo mode. If only one
  is set, the app still falls back to demo mode.

---

## Environment variables

Copy `.env.example` to `.env.local` and fill in what you need. All variables are
`NEXT_PUBLIC_*`, so they are inlined into the browser bundle at build time —
restart the dev server, or rebuild/redeploy, after changing them.

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase mode | Project URL, e.g. `https://xxxx.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase mode | Public anon / publishable key (never the service-role key) |
| `NEXT_PUBLIC_SITE_URL` | Recommended for QR | Public origin used in the QR code, copy-link and poster, e.g. `https://your-domain.com` (no trailing slash). If unset, the current browser origin is used. |
| `NEXT_PUBLIC_SITE_PRICE` | Taking payments | Price in rupees, shown and pre-filled in the UPI app. The payee is fixed in `src/lib/payment.ts` |

When `NEXT_PUBLIC_SITE_URL` is unset or points to `localhost` / `127.0.0.1`, the
QR page shows a warning that the poster will only work on this computer.

---

## Supabase mode

To hand this setup to someone else, give them [SUPABASE_SETUP.md](SUPABASE_SETUP.md).

The app talks to Supabase directly from the browser with the anon key. Row Level
Security (RLS) restricts writes to the signed-in owner, and a public storage
bucket holds pharmacist photos.

### 1. Create the schema

In your Supabase project open **SQL Editor** and run, in order:

1. `supabase/migrations/20261229000000_init.sql` — tables, triggers, RLS
   policies, column grants and the public `pharmacy-media` storage bucket
   (JPG/PNG/WebP, 5 MB limit).
2. `supabase/migrations/20261230000000_self_serve_sites.sql` — the `design`
   column and address rules. It also removes `claim_demo_pharmacy()`.
3. `supabase/migrations/20261231000000_site_requests.sql` — requests, team
   accounts, pausing, licence copies and stock photos (private `pharmacy-files`
   bucket).
4. `supabase/migrations/20261231120000_request_location.sql` — state and PIN
   code on requests.
5. `supabase/migrations/20270101000000_retail_licence_forms.sql` — retail
   licence is Form 20/21.
6. `supabase/migrations/20270102000000_hospital_prices.sql` — hospital flag,
   purchase and sale prices.
7. `supabase/migrations/20270103000000_weekly_stock_file.sql` — saves a whole
   stock file at once.
8. `supabase/migrations/20270104000000_document_types.sql` — the documents an
   owner can upload.
9. `supabase/migrations/20270105000000_request_address.sql` — pharmacy address on
   requests.
10. `supabase/migrations/20270106000000_payment_screenshot.sql` — payment
    screenshot on requests.
11. `supabase/migrations/20270107000000_stock_quantity.sql` — two stock statuses
    and a quantity.
12. `supabase/migrations/20270108000000_address_holds.sql` — holds an address
    before payment, one website per email, and the public stock list.
13. `supabase/migrations/20270109000000_private_prices.sql` — prices are
    readable only through that list. Deploy the app first.
14. `supabase/migrations/20270110000000_price_visibility.sql` — preserves existing displays and defaults new shops to private prices. Apply after step 13 and before deploying the new profile controls.
15. `supabase/migrations/20270111000000_team_emails.sql` — team members by email.
16. `supabase/migrations/20270112000000_register_then_activate.sql` — login at
    registration, payment at activation. Apply together with the matching code.
17. `supabase/migrations/20270113000000_alerts.sql` — marks which alert emails
    are due.
18. `supabase/migrations/20270114000000_several_sites.sql` — several websites
    per login. Apply together with the matching code.
19. `supabase/migrations/20270115000000_payment_amount.sql` — the amount the
    owner paid. Apply before the matching code.
20. `supabase/seed.sql` (optional) — inserts the sample pharmacy shown at `/demo`
   (`Sharma Medical Store (Demo)`, id `00000000-0000-4000-8000-000000000001`,
   slug `demo`) and its 28 sample medicines. Re-running it is safe: existing
   rows are kept.

### 2. Allow sign-up

In **Authentication → Sign In / Providers**, keep **Email** enabled and allow new
users to sign up. **Email confirmation must stay on**: a registered site is handed
to whoever confirms its email. Set **Site URL** under
**URL Configuration** to your domain so the confirmation link returns there.
For more than a handful of sign-ups, configure your own SMTP server.

### 3. Configure the app

Put the project URL and anon key in `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Restart `npm run dev`. The demo mode badge disappears.

### 4. Add team members

List their email in the SQL editor. They sign up at `/signup`, confirm the email,
then open `/team`.

```sql
insert into public.platform_admin_emails (email) values ('person@example.com');
```

### Login emails

Registering calls the `invite-owner` Edge Function
(`supabase/functions/invite-owner`, deployed with `verify_jwt` off because the
caller has no login yet; it only emails registered owners, every 5 minutes at most). It emails the owner their address, username and a
one-time button to choose a password at `/account`. In the dashboard:

1. **Authentication → SMTP Settings**: set a custom sender. The built-in one
   doesn't deliver to customers. Host `smtp.hostinger.com`, port `465`, the
   company mailbox as username and sender, and its password. (For Gmail: host
   `smtp.gmail.com` and a Google app password.)
2. **Authentication → Email Templates**: paste `supabase/templates/invite.html`
   into **Invite user** and `recovery.html` into **Reset password**.
3. **Authentication → Providers → Email**: set the OTP expiry to `86400` so the
   button works for a day.

### Alert emails

The `send-alerts` Edge Function (also deployed with `verify_jwt` off) emails
everyone in `platform_admin_emails` when a payment arrives, and the owner when
their website goes live. The database marks what is due, so a failed email goes
out with the next alert. Under **Edge Functions → Secrets** set `SMTP_USER` (the
company mailbox on Hostinger), `SMTP_PASS` (its password) and, once the site has its
own domain, `SITE_URL`.

### 5. What happens to a request

`register_site()` keeps the address and refuses an email that already has a
website. `claim_site()` creates the hidden website at the owner's first login;
without a login within two days the address is free again. `request_activation()`
stores the payment and `approve_site_request()` makes the website public. The
constraint `public_sites_are_activated` stops anyone publishing before that.
Addresses can't be changed after registration. Reserved addresses are listed in both
`src/lib/design.ts` and the latest migration; add any new top-level route there
(`npm test` checks this).

### 6. Going live checklist

- Have a lawyer review `/terms`.
- Pause a site from `/team` when it is unpaid or an authority requires it. The
  owner keeps access and data but cannot undo the pause.
- Set `NEXT_PUBLIC_SITE_URL` to your deployed origin and redeploy so the QR
  code and poster point to the real site.
- Re-run `supabase/seed.sql` only on a fresh project; it never overwrites
  claimed rows.

### What RLS protects

- Public visitors can read only published, unpaused pharmacies, their medicines,
  and licence copies the owner chose to show. Stock photos are never public.
- Purchase and sale prices are blank for everyone but the owner unless the
  owner enables each price independently (`list_medicines()`).
- Only team accounts can read requests, approve them or pause a site. Team
  accounts cannot open licence copies or stock photos that aren't public.
- Signed-in owners can read and update only their own pharmacy row, and read /
  add / edit / delete medicines of their own pharmacy.
- Owners cannot change `owner_id`, `slug`, `is_demo`, `paused` or `stock_updated_at`
  directly; `stock_updated_at` is refreshed by triggers whenever a medicine is
  added, edited or deleted.
- Storage objects can be written only inside a folder named after the owner's
  auth user id.

---

## Medicine stock and weekly Excel update

Each medicine has: name, generic name / salt, manufacturer (optional), pack
size, category, stock status (`in_stock` or `out_of_stock`), an optional
quantity in packs, and a "prescription required" flag. Status and quantity are
both public; an out-of-stock medicine has no quantity.

**Public prices** in Pharmacy profile lets owners show purchase prices, selling prices, both or neither. Hospital status changes only the pharmacy label. Hidden prices remain in the owner’s inventory and Excel download.

**Add / edit** from **Stock → Add medicine** or the row's edit action.
**Weekly update** from **Stock → Update from Excel**: download the current list
as `.xlsx`, edit it, upload it. A preview shows what will be updated, added or
needs checking, and the whole file is saved in one step or not at all.

- Rows match an existing medicine by name and pack size (ignoring case and
  extra spaces). Matches are updated, others are added.
- Blank cells and missing columns keep the existing value.
- Medicines missing from the file stay as they are, unless the owner ticks
  "Mark medicines missing from this file as out of stock".
- Only the name is needed for existing medicines; new ones also need a generic
  name and pack size.
- A quantity of `0` or less means out of stock, a higher one means in stock.
  Changing the status to "Out of stock" clears the quantity. Repeated rows
  (batches) are added up. Common billing
  software headings such as `Item Name`, `Closing Stock`, `Salt`, `PTR` are
  recognised, also below a title row. See `src/lib/stock-import.ts`.
- All pharmacies can import both prices. Importing does not change visibility.
- `.xlsx` or `.csv`, up to 5 MB, first sheet only. Old `.xls` files must be
  saved as `.xlsx` first.

Every stock change refreshes the public **last updated** timestamp; the page
shows a friendly freshness hint as the list gets older than a week.

---

## QR poster

Open **QR poster** from the dashboard:

- **Print poster** prints only the poster, sized for A4 portrait (10 mm
  margins) via print CSS.
- **Download PNG** renders a 1200 × 1600 px image named
  `frevopharma-qr-<slug>.png`, ready to share or take to a print shop.
- **Copy link** copies the public URL (falls back to selecting the link if the
  browser blocks clipboard access).
- **Open page** opens the pharmacy's site in a new tab.

The QR always encodes the public URL derived from `NEXT_PUBLIC_SITE_URL` (or the
current browser origin), so it stays the same when you update stock.

---

## Scripts

```bash
npm run dev      # start the dev server (http://localhost:3000)
npm test         # address rules, design parsing, payment link, weeks
npm run lint     # ESLint (Next.js config with strict React 19 hooks rules)
npm run build    # production build + TypeScript check
npm run start    # serve the production build
```

## Project structure

```text
src/
  app/
    layout.tsx                 Root layout, fonts, providers, title template
    page.tsx                   Landing page
    start/page.tsx             Visitor designer
    team/page.tsx              Requests and customers
    terms/page.tsx             Terms
    signup/page.tsx            Owner sign-up
    [slug]/page.tsx            One pharmacy's site
    globals.css                Tailwind theme, utilities, print styles
    admin/
      login/page.tsx           Login route
      (dashboard)/
        layout.tsx             Auth-guarded dashboard shell
        page.tsx               Overview
        design/page.tsx        Website design editor
        stock/page.tsx         Stock manager
        profile/page.tsx       Pharmacy profile editor
        qr/page.tsx            QR poster
  components/
    providers/                 App data/auth provider, toast provider
    public/                    Public page, medicine browser, shared sections
    admin/                     Dashboard screens and modals
    ui/                        Buttons, modal, loader, brand, QR helper
  lib/
    constants.ts               Categories, statuses, demo credentials, storage keys
    design.ts                  Page design defaults, address rules
    i18n.ts                    Public page text (English + Hindi) and translate()
    hindi.ts                   Hindi for all other pages, keyed by the English
    types.ts                   Shared types
    utils.ts                   Formatting, validation, date helpers
    seed.ts                    Demo seed pharmacy generator
    payment.ts                 UPI payment QR link
    data/supabase.ts           Supabase queries and mutations
    data/requests.ts           Site requests and team actions
    data/files.ts              Licence copies and stock photos
    supabase/client.ts         Browser Supabase client
supabase/
  migrations/20261229000000_init.sql
  migrations/20261230000000_self_serve_sites.sql
  migrations/20261231000000_site_requests.sql
  migrations/20261231120000_request_location.sql
  migrations/20270101000000_retail_licence_forms.sql
  migrations/20270102000000_hospital_prices.sql
  migrations/20270103000000_weekly_stock_file.sql
  migrations/20270104000000_document_types.sql
  migrations/20270105000000_request_address.sql
  migrations/20270106000000_payment_screenshot.sql
  migrations/20270107000000_stock_quantity.sql
  migrations/20270108000000_address_holds.sql
  migrations/20270109000000_private_prices.sql
  migrations/20270110000000_price_visibility.sql
  rules.test.mjs             Runs the migrations and checks the rules above
  seed.sql
public/
  pharmacist-demo.svg          Placeholder pharmacist photo (demo seed)
```

## Deployment notes

- The app is a static/client-rendered Next.js app; Vercel or any static-capable
  Next.js host works.
- Add the environment variables from `.env.example` to the hosting provider's
  project settings before building. Set `NEXT_PUBLIC_SITE_URL` to the final
  production origin.
- In Supabase, no redirect URLs are needed because auth is email + password
  only. Keep the service-role key out of all `NEXT_PUBLIC_*` variables.
- The public page is readable by anyone with the link; publish only details the
  pharmacy is comfortable making public. Do not add customer data or
  ordering features without reviewing the legal and privacy requirements that
  apply to your use case.
