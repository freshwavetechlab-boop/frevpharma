// Runs every migration in a throwaway Postgres and checks the rules that
// protect money and private data. Run with: npm test
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

const OWNER = "00000000-0000-4000-9000-000000000001";
const TEAM = "00000000-0000-4000-9000-000000000002";
const OTHER = "00000000-0000-4000-9000-000000000003";

const db = new PGlite();
await db.exec(`
  create role anon; create role authenticated;
  create schema auth; create schema storage;
  create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
  create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name, '/') $$;
  grant usage on schema public, auth to anon, authenticated;
  insert into auth.users values
    ('${OWNER}', 'owner@x.in', now()), ('${TEAM}', 'team@x.in', now()), ('${OTHER}', 'other@x.in', now());
`);
const folder = new URL("./migrations/", import.meta.url);
for (const file of readdirSync(folder).sort()) {
  await db.exec(readFileSync(new URL(file, folder), "utf8"));
}
await db.exec(readFileSync(new URL("./seed.sql", import.meta.url), "utf8"));
await db.query("insert into public.platform_admins values ($1)", [TEAM]);

/** Runs SQL the way the browser would: as a visitor, or as a signed-in user. */
async function as(uid, sql, params = []) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('test.uid', $1, true)", [uid ?? ""]);
    await tx.exec(`set local role ${uid ? "authenticated" : "anon"}`);
    return (await tx.query(sql, params)).rows;
  });
}
const register = (slug, email, phone = "9876543210", uid = null) =>
  as(
    uid,
    `select public.register_site($1, 'Shop', 'Pune', 'Maharashtra', '411001', '1 Road',
      'Name', $3, $2, '{}', true)`,
    [slug, email, phone],
  );
const PROOF = "data:image/jpeg;base64,AAAA";
const siteId = async (slug) =>
  (await db.query("select id from public.pharmacies where slug = $1", [slug])).rows[0]?.id;
const pay = async (uid, slug = "pune-care") =>
  as(uid, "select public.request_activation($1, '', $2, 4999.5)", [await siteId(slug), PROOF]);
const requestId = async (slug) =>
  (await db.query("select id from public.site_requests where slug = $1", [slug])).rows[0]?.id;
const approve = async (uid, slug) =>
  as(uid, "select public.approve_site_request($1)", [await requestId(slug)]);
const mySite = async (uid) =>
  (await as(uid, "select id, slug, activation, is_published from public.pharmacies where owner_id = auth.uid()"))[0];

test("team access needs a listed and confirmed email", async () => {
  const isAdmin = async () => (await as(OTHER, "select public.is_platform_admin() a"))[0].a;
  assert.equal(await isAdmin(), false);
  await db.exec("insert into public.platform_admin_emails values ('other@x.in')");
  assert.equal(await isAdmin(), true);
  await db.query("update auth.users set email_confirmed_at = null where id = $1", [OTHER]);
  assert.equal(await isAdmin(), false);
  await db.query("update auth.users set email_confirmed_at = now() where id = $1", [OTHER]);
  await db.exec("delete from public.platform_admin_emails");
  await assert.rejects(as(OTHER, "insert into public.platform_admin_emails values ('other@x.in')"), /permission denied/);
});

test("one address and one email per website", async () => {
  await register("pune-health", "Owner@x.in");
  await assert.rejects(register("pune-health", "b@x.in"), /already taken/);
  // Registering again before logging in replaces the first try.
  await register("pune-care", "owner@x.in");
  assert.equal(await requestId("pune-health"), undefined);

  await as(OWNER, "select public.claim_site()");
  await assert.rejects(register("second-shop", "OWNER@x.in"), /already has a website/);
  await assert.rejects(register("pune-care", "b@x.in"), /already taken/);

  // An address nobody logged in for is free again after two days.
  await register("slow-shop", "c@x.in");
  await db.exec("update public.site_requests set created_at = now() - interval '3 days'");
  await register("slow-shop", "d@x.in");
  assert.equal((await mySite(OWNER)).slug, "pune-care");
});

test("only a confirmed email gets the website", async () => {
  await register("other-shop", "other@x.in");
  await db.query("update auth.users set email_confirmed_at = null where id = $1", [OTHER]);
  await as(OTHER, "select public.claim_site()");
  assert.equal(await mySite(OTHER), undefined);
  await db.query("update auth.users set email_confirmed_at = now() where id = $1", [OTHER]);
  await as(OTHER, "select public.claim_site()");
  assert.equal((await mySite(OTHER)).slug, "other-shop");
});

test("a website is public only after the team confirms the payment", async () => {
  const { id } = await mySite(OWNER);
  const publish = () =>
    as(OWNER, "update public.pharmacies set is_published = true where id = $1", [id]);
  const visible = async () =>
    (await as(null, "select id from public.pharmacies where id = $1", [id])).length;

  await assert.rejects(publish(), /public_sites_are_activated/);
  await assert.rejects(
    as(OWNER, "update public.pharmacies set activation = 'approved' where id = $1", [id]),
    /permission denied/,
  );
  await assert.rejects(approve(TEAM, "pune-care"), /already approved or no longer/);
  // Whether an email is due; reading it clears it, as the email function does.
  const alertDue = async () => {
    const { rows } = await db.query("select alert_due from public.site_requests where slug = 'pune-care'");
    await db.query("update public.site_requests set alert_due = false");
    return rows[0].alert_due;
  };
  assert.equal(await alertDue(), false);
  await assert.rejects(pay(null), /permission denied/);
  await assert.rejects(as(OWNER, "select public.request_activation($1, '', '')", [id]), /screenshot/);
  await assert.rejects(as(OWNER, "select public.request_activation($1, '', $2, -1)", [id, PROOF]), /check your details/);

  await pay(OWNER);
  assert.equal((await mySite(OWNER)).activation, "pending");
  assert.equal(await alertDue(), true);
  assert.equal(await alertDue(), false);
  assert.equal((await mySite(OTHER)).activation, "registered");
  await assert.rejects(pay(OWNER), /already sent/);
  await assert.rejects(publish(), /public_sites_are_activated/);
  await assert.rejects(approve(OWNER, "pune-care"), /Only the FrevoPharma team/);
  assert.deepEqual(await as(OWNER, "select id from public.site_requests"), []);

  // The team declines, the owner sends it again, the team approves.
  await as(TEAM, "update public.site_requests set status = 'declined' where slug = 'pune-care'");
  assert.equal((await mySite(OWNER)).activation, "declined");
  assert.equal(await alertDue(), false);
  await assert.rejects(register("pune-care", "b@x.in"), /already taken/);
  await pay(OWNER);
  assert.equal(await visible(), 0);
  assert.equal(await alertDue(), true);
  await approve(TEAM, "pune-care");
  assert.equal(await visible(), 1);
  assert.equal(await alertDue(), true);

  // From here the owner decides.
  await as(OWNER, "update public.pharmacies set is_published = false where id = $1", [id]);
  assert.equal(await visible(), 0);
  await publish();
});

test("owners independently control public prices for both pharmacy types", async () => {
  const [{ id }] = await as(OWNER, "select id from public.pharmacies where owner_id = auth.uid()");
  await as(OWNER, "update public.pharmacies set is_published = true, in_hospital = true where id = $1", [id]);
  const medicine = (row) => JSON.stringify([{
    name: "M", generic_name: "G", manufacturer: "", pack_size: "1", category: "Skin Care",
    status: "in_stock", quantity: 5, prescription_required: false, sort_order: 1, ...row,
  }]);
  const save = (row) => as(OWNER, "select public.save_stock($1, $2)", [id, medicine(row)]);
  await save({ id: null, purchase_price: 43, sale_price: 70 });
  const prices = async (uid) =>
    (await as(uid, "select id, purchase_price::float p, sale_price::float s from public.list_medicines($1)", [id]))
      .map((row) => [row.p, row.s]);
  assert.deepEqual(await prices(null), [[null, null]]);
  for (const hospital of [true, false]) {
    for (const purchase of [true, false]) {
      for (const sale of [true, false]) {
        await as(OWNER, "update public.pharmacies set in_hospital = $2, show_purchase_price = $3, show_sale_price = $4 where id = $1", [id, hospital, purchase, sale]);
        const shown = [[purchase ? 43 : null, sale ? 70 : null]];
        assert.deepEqual(await prices(null), shown);
        assert.deepEqual(await prices(OTHER), shown);
        assert.deepEqual(await prices(OWNER), [[43, 70]]);
      }
    }
  }
  assert.deepEqual(await prices(null), [[null, null]]);
  assert.deepEqual(await prices(OTHER), [[null, null]]);
  assert.deepEqual(await prices(OWNER), [[43, 70]]);
  for (const uid of [null, OTHER]) {
    await assert.rejects(as(uid, "select purchase_price from public.medicines"), /permission denied/);
    await assert.rejects(as(uid, "select * from public.medicines"), /permission denied/);
  }

  // Owners can still edit, and a hidden site shows nothing.
  const [{ id: medicineId }] = await as(OWNER, "select id from public.list_medicines($1)", [id]);
  await save({ id: medicineId, purchase_price: 44, sale_price: 71 });
  await as(OWNER, "update public.medicines set sale_price = 72 where id = $1", [medicineId]);
  assert.deepEqual(await prices(OWNER), [[44, 72]]);
  await as(OWNER, "update public.pharmacies set is_published = false where id = $1", [id]);
  assert.deepEqual(await prices(null), []);
  await as(OWNER, "delete from public.medicines where id = $1", [medicineId]);
  assert.deepEqual(await prices(OWNER), []);
});

test("one login can own several websites, each paid for separately", async () => {
  const sites = async (uid) =>
    (await as(uid, "select slug, activation, is_published from public.pharmacies where owner_id = auth.uid() order by slug"));
  // Only from inside the login: not a visitor, nor someone else's login.
  await assert.rejects(register("branch-two", "owner@x.in"), /Log in to add/);
  await assert.rejects(register("branch-two", "owner@x.in", "9876543210", OTHER), /Log in to add/);

  await register("branch-two", "owner@x.in", "9876543210", OWNER);
  await register("branch-three", "owner@x.in", "9876543210", OWNER);
  assert.deepEqual((await sites(OWNER)).map((site) => site.slug), ["branch-three", "branch-two", "pune-care"]);
  assert.deepEqual((await sites(OTHER)).map((site) => site.slug), ["other-shop"]);

  // Paying for one changes only that one, and only its owner can pay for it.
  await assert.rejects(pay(OTHER, "branch-two"), /already sent/);
  await pay(OWNER, "branch-two");
  await approve(TEAM, "branch-two");
  const status = Object.fromEntries((await sites(OWNER)).map((site) => [site.slug, site.activation]));
  assert.deepEqual(status, { "branch-three": "registered", "branch-two": "approved", "pune-care": "approved" });
  await assert.rejects(
    as(OTHER, "update public.pharmacies set name = 'x' where slug = 'branch-two' returning id").then((rows) => assert.equal(rows.length, 1)),
  );

  // At most three unpaid websites hold an address.
  await register("branch-four", "owner@x.in", "9876543210", OWNER);
  await register("branch-five", "owner@x.in", "9876543210", OWNER);
  await assert.rejects(register("branch-six", "owner@x.in", "9876543210", OWNER), /not activated yet/);

  // A deleted login that registers again gets every website back.
  await db.exec("update public.pharmacies set owner_id = null where slug like 'branch-%'");
  await as(OWNER, "select public.claim_site()");
  assert.equal((await sites(OWNER)).length, 5);
});

test("preview details reach only the team", async () => {
  const save = (phone, email = "", pincode = "201301") =>
    as(null, "select public.save_design_lead($1, $2, 'Shop', 'Noida', 'Uttar Pradesh', $3)", [phone, email, pincode]);
  await save("9876543210");
  await save("9876543210", "Lead@x.in", "2013");
  const rows = await as(TEAM, "select phone, email, pincode from public.design_leads");
  assert.deepEqual(rows, [{ phone: "9876543210", email: "lead@x.in", pincode: "" }]);
  await assert.rejects(save("12345"), /check constraint/);
  await assert.rejects(as(null, "select * from public.design_leads"), /permission denied/);
  assert.deepEqual(await as(OWNER, "select * from public.design_leads"), []);
  assert.deepEqual(await as(OWNER, "delete from public.design_leads returning phone"), []);
  assert.equal((await as(TEAM, "delete from public.design_leads returning phone")).length, 1);
  await db.exec(`insert into public.design_leads (phone) select '9' || lpad(n::text, 9, '0') from generate_series(1, 100) n`);
  await assert.rejects(save("9876543210"), /too many requests/);
});
