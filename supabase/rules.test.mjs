// Runs every migration in a throwaway Postgres and checks the rules that
// protect money and private data. Run with: npm test
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

const OWNER = "00000000-0000-4000-9000-000000000001";
const TEAM = "00000000-0000-4000-9000-000000000002";
const OTHER = "00000000-0000-4000-9000-000000000003";
const A = "00000000-0000-4000-a000-000000000001";
const B = "00000000-0000-4000-a000-000000000002";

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
const reserve = (slug, email, token) =>
  as(null, "select public.reserve_site($1, $2, $3)", [slug, email, token]);
const submit = (slug, email, token) =>
  as(
    null,
    `select public.submit_site_request($1, 'Shop', 'Pune', 'Maharashtra', '411001', '1 Road',
      'Name', '9876543210', $2, '{}', '', 'data:image/jpeg;base64,AAAA', true, $3)`,
    [slug, email, token],
  );
const approve = async (email, slug) => {
  const { rows } = await db.query("select id from public.site_requests where email = $1", [email]);
  return as(TEAM, "select public.approve_site_request($1, $2)", [rows[0].id, slug]);
};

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

test("only one visitor can reach payment for an address", async () => {
  await reserve("pune-health", "owner@x.in", A);
  await reserve("pune-health", "owner@x.in", A); // Same visitor, page reloaded.
  await assert.rejects(reserve("pune-health", "b@x.in", B), /Someone else is paying/);
  await assert.rejects(submit("pune-health", "b@x.in", B), /Someone else is paying/);

  // Choosing another address lets go of the first.
  await reserve("pune-care", "owner@x.in", A);
  await reserve("pune-health", "b@x.in", B);
  await db.exec("update public.site_holds set expires_at = now() - interval '1 minute'");
  await reserve("pune-health", "owner@x.in", A);

  await submit("pune-health", "Owner@x.in", A);
  await assert.rejects(reserve("pune-health", "b@x.in", B), /already taken/);
  await assert.rejects(as(null, "select * from public.site_holds"), /permission denied/);
});

test("one email gets one website", async () => {
  await assert.rejects(reserve("second-shop", "owner@x.in", A), /already has a website/);
  await approve("owner@x.in", "pune-health");
  await as(OWNER, "select public.claim_site()");
  await assert.rejects(reserve("second-shop", "OWNER@x.in", A), /already has a website/);

  // An owner whose login email is not the one on their request.
  await db.query("update auth.users set email = 'new@x.in' where id = $1", [OWNER]);
  await assert.rejects(reserve("second-shop", "new@x.in", A), /already has a website/);
  await db.query(
    `insert into public.site_requests (slug, pharmacy_name, owner_name, phone, email)
     values ('second-shop', 'Shop', 'Name', '9876543210', 'new@x.in')`,
  );
  await assert.rejects(approve("new@x.in", "second-shop"), /already owns a website/);

  // The team can't hand out an address that someone else is waiting for.
  await submit("third-shop", "c@x.in", B);
  await assert.rejects(approve("c@x.in", "second-shop"), /reserved for another customer/);

  // Declining frees both the address and the email.
  await as(TEAM, "update public.site_requests set status = 'declined' where slug = 'third-shop'");
  await reserve("third-shop", "c@x.in", A);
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
