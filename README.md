# FrevoPharma

Websites for retail pharmacies in India, sold by Frevo Technologies.

1. A visitor designs a site at `/start` without an account and sees a preview.
2. A "Make it yours" popup shows the company's payment QR code and a short form.
3. The team checks the request and payment at `/team` and approves it.
4. The owner creates a login with the same email and gets the site, at an
   address such as `your-domain.com/sharma-medical`. They add licences, stock and
   dated stock photos, then publish.

Owners are responsible for their own content; the team does not verify it (see
`/terms`). Pages are bilingual (English / Hindi).

Each public page shows the pharmacy's name, drug licence details, registered
pharmacist (name, registration number, photo) and a weekly-updated medicine
availability list, with a ready-to-print QR poster for the billing counter.
Customers can check whether a medicine is in stock before visiting — **nothing
is sold, ordered, paid for or delivered online**.

> **Independent demo project.** FrevoPharma is not affiliated with, approved by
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
| Landing page | `/` | What FrevoPharma is, links to the designer and the example site |
| Designer | `/start` | No account: name, colours, logo, live preview, full preview, "Make it yours" popup with QR |
| Team | `/team` | Check requests, approve or decline, send the login link on WhatsApp, record "paid until", pause a site |
| Terms | `/terms` | Owner responsibility, pausing, data kept, complaints contact |
| Owner sign-up | `/signup` | Email + password; the email must match an approved request |
| Licences and photos | `/admin/records` | Licences and documents (shown on the site, can be hidden) and private stock photos by date and week |
| Pharmacy site | `/<slug>` | One per pharmacy: owner's colours, logo and layout, licence, pharmacist, searchable stock, uploaded licences and documents, EN/HI switch. `/demo` is the sample |
| Owner login | `/admin/login` | Email + password sign-in, demo credentials pre-filled in demo mode |
| Website design | `/admin/design` | Colour, background, logo, tagline and section layout with a live preview |
| Overview | `/admin` | Publication status, stock counts, last-updated freshness, top action links |
| Stock manager | `/admin/stock` | Add / edit / delete medicines, search + status/category filters, CSV import with preview and validation |
| Pharmacy profile | `/admin/profile` | Edit name, licence, address, phone, pharmacist details, photo upload, publish / unpublish toggle, inline validation |
| QR poster | `/admin/qr` | Live A4 poster preview, Print (A4), Download PNG (1200 × 1600), Copy link, Open public page |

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

Open <http://localhost:3000> and choose **Design your website**, approve the
request at <http://localhost:3000/team>, then sign up with the same email. Or use
<http://localhost:3000/admin/login> to manage the sample pharmacy at `/demo`.

**Demo owner credentials**

- Email: `owner@demo.frevopharma.in`
- Password: `demo1234`

Demo mode notes:

- The demo pharmacy is **Sharma Medical Store (Demo)**, Lucknow, with 28 sample
  medicines. Every licence, registration and contact value is a placeholder.
  Sample brand names are real-world products, but the stock statuses are
  illustrative only.
- Requests, approvals and photos stay in that browser. Nothing reaches the team,
  `/team` is open to anyone, and only one approved site is held at a time. Use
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
| `NEXT_PUBLIC_UPI_ID` | Taking payments | Company UPI ID for the popup's payment QR. Empty: no QR, only the request form |
| `NEXT_PUBLIC_SITE_PRICE` | Optional | Price in rupees, shown and pre-filled in the UPI app |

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
7. `supabase/seed.sql` (optional) — inserts the sample pharmacy shown at `/demo`
   (`Sharma Medical Store (Demo)`, id `00000000-0000-4000-8000-000000000001`,
   slug `demo`) and its 28 sample medicines. Re-running it is safe: existing
   rows are kept.

### 2. Allow sign-up

In **Authentication → Sign In / Providers**, keep **Email** enabled and allow new
users to sign up. **Email confirmation must stay on**: an approved site is handed
to whoever confirms the requested email. Set **Site URL** under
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

Each team member signs up at `/signup`, confirms their email, then you run this
in the SQL editor. They then sign in at `/team`.

```sql
insert into public.platform_admins (user_id)
select id from auth.users where email = 'person@example.com';
```

### 5. What happens to a request

`submit_site_request()` stores it, `approve_site_request()` creates an
unpublished site, and `claim_site()` gives it to the owner at first login.
Addresses can't be changed after approval. Reserved addresses are listed in both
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

## Medicine stock and CSV import

Each medicine has: name, generic name / salt, manufacturer (optional), pack
size, category, stock status (`in_stock`, `low_stock`, `out_of_stock`) and a
"prescription required" flag.

**Hospital pharmacies** tick "This pharmacy is inside a hospital" in the
profile. Each medicine then also has a purchase price and a sale price per
pack, shown publicly. Other pharmacies never see or upload prices.

**Add / edit** from **Stock → Add medicine** or the row's edit action.
**Import** from **Stock → Import CSV**. The dialog has a **Download template**
button and shows a preview with skipped-row reasons before anything is added;
valid rows are appended, existing medicines are kept.

Expected columns (header names are case-insensitive; several aliases such as
`medicine_name`, `salt_name`, `pack`, `stock` are accepted):

```csv
name,generic_name,manufacturer,pack_size,category,status,prescription_required
Paracetamol 500 mg,Paracetamol 500 mg,ABC Pharma,15 tablets,Fever & Pain,in_stock,no
Cetirizine 10 mg,Cetirizine 10 mg,XYZ Labs,10 tablets,Respiratory,low_stock,no
```

- `name`, `generic_name` and `pack_size` are required — rows missing any of
  them are skipped and listed.
- `category` is matched against the 10 built-in categories (Fever & Pain,
  Diabetes Care, Heart Care, Antibiotics, Respiratory, Digestive Care,
  Vitamins & Supplements, Baby & Mother Care, Skin Care, Devices & First Aid);
  an unknown value is kept as a custom category. Empty defaults to
  `Fever & Pain`.
- `status`: values containing "out" (or `no`, `0`,
  `unavailable`) become `out_of_stock`; values containing "low" / "limited" /
  "few" become `low_stock`; anything else (including empty) becomes `in_stock`.
- `prescription_required`: `yes`, `y`, `true`, `1`, `required` or `rx` mean
  true; anything else means false.
- `purchase_price` (or `purchase_rate`, `ptr`) and `sale_price` (or
  `sale_rate`, `ptc`) are read for hospital pharmacies and ignored for others.
  Blank is allowed and flagged on the dashboard; an invalid amount skips the row.
- Files must be `.csv` and at most 1.5 MB.

Every stock change refreshes the public **last updated** timestamp; the page
shows a friendly freshness hint as the list gets older than a week.

---

## QR poster

Open **QR poster** from the dashboard:

- **Print poster** prints only the poster, sized for A4 portrait (10 mm
  margins) via print CSS.
- **Download PNG** renders a 1200 × 1600 px image named
  `frevopharma-qr-<slug>.png`, suitable for WhatsApp or a local print shop.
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
      login/page.tsx           Owner login route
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
    i18n.ts                    English + Hindi dictionary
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
