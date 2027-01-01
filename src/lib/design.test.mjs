// Run with: npm test
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { getPayment } from "./payment.ts";
import { cleanPhone, weekStart } from "./dates.ts";
import { getPageChecks, parsePrice } from "./utils.ts";
import { DOCUMENT_TYPES } from "./constants.ts";
import { DEFAULT_DESIGN, getSlugError, parseDesign, RESERVED_SLUGS, slugify } from "./design.ts";

test("slugs", () => {
  assert.equal(slugify("  Sharma & Sons Médical! "), "sharma-sons-m-dical");
  assert.equal(slugify("शर्मा मेडिकल"), "");
  assert.equal(getSlugError("sharma-medical"), null);
  for (const bad of ["", "ab", "-abc", "abc-", "a--b", "Abc", "a/b/c", "admin", "demo", "x".repeat(41)]) {
    assert.ok(getSlugError(bad), bad);
  }
});

test("untrusted design falls back to defaults", () => {
  for (const bad of [null, "x", [], { hue: "red; }", tone: "x", showQr: 1, tagline: {} }, { hue: 999 }]) {
    assert.deepEqual(parseDesign(bad), DEFAULT_DESIGN);
  }
  assert.equal(parseDesign({ hue: 0 }).hue, 0);
});

test("there is no payment QR until a valid UPI ID is set", () => {
  const upi = getPayment("sharma-medical", { upiId: "frevo@okbank", price: "4999" });
  assert.equal(
    upi.link,
    "upi://pay?pa=frevo@okbank&pn=Frevo%20Technologies%20LLP&tn=FrevoPharma%20sharma-medical&cu=INR&am=4999",
  );
  assert.equal(getPayment("x", { upiId: "frevo@okbank", price: "abc" }).amount, null);
  for (const upiId of ["", "nonsense", "a@b&am=1"]) {
    assert.equal(getPayment("x", { upiId, price: "" }), null);
  }
});

test("prices", () => {
  for (const [text, price] of [["", null], ["0", 0], ["24.5", 24.5], [" ₹ 1,049.00", 1049], ["Rs. 1,20,000", 120000], ["23.4571", 23.46]]) {
    assert.equal(parsePrice(text), price, text);
  }
  for (const bad of ["12,50", "-5", "abc", "1e9", "10/-", "99999999"]) {
    assert.ok(Number.isNaN(parsePrice(bad)), bad);
  }
});

test("the checklist flags what an inspection would", () => {
  const medicine = { manufacturer: "Cipla", purchasePrice: 0, salePrice: 5 };
  const site = {
    showPurchasePrice: true, showSalePrice: true,
    licenceNumber: "1", licenceHolder: "A", licenceValidUntil: "2020-01-01",
    addressLine1: "1", city: "L", state: "UP", pincode: "",
    pharmacistName: "B", pharmacistRegistrationNumber: "2", pharmacistPhotoUrl: "",
    isPublished: true, paused: true, stockUpdatedAt: "2020-01-01T00:00:00Z",
    medicines: [medicine, { ...medicine, salePrice: null }, { ...medicine, manufacturer: " " }],
  };
  assert.deepEqual(getPageChecks(site), {
    licence: true, licenceExpired: true, address: false, pharmacist: false,
    stock: false, unpriced: 2, published: false,
  });
});

test("stock photos are grouped into Monday weeks", () => {
  assert.equal(weekStart("2026-12-28"), "2026-12-28"); // Monday
  assert.equal(weekStart("2027-01-03"), "2026-12-28"); // Sunday
  assert.equal(weekStart("2027-01-04"), "2027-01-04");
});

test("phone numbers", () => {
  assert.equal(cleanPhone("+91 98765-43210"), "9876543210");
  assert.equal(cleanPhone("98765 43210"), "9876543210");
  assert.equal(cleanPhone("12345"), null);
});

test("every top-level route and reserved word is blocked in SQL too", () => {
  const sql = readFileSync(
    new URL("../../supabase/migrations/20261231000000_site_requests.sql", import.meta.url),
    "utf8",
  );
  const list = sql.match(/slug not in \(([^)]+)\)/)[1].match(/[a-z]+/g);
  assert.deepEqual([...list].sort(), [...RESERVED_SLUGS].sort());

  const routes = readdirSync(new URL("../app", import.meta.url), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !/^[[(]/.test(entry.name))
    .map((entry) => entry.name);
  for (const route of routes) assert.ok(RESERVED_SLUGS.includes(route), route);
});

test("the database accepts exactly the documents in the dropdown", () => {
  const sql = readFileSync(
    new URL("../../supabase/migrations/20270104000000_document_types.sql", import.meta.url),
    "utf8",
  );
  const labels = [...sql.split("label in (")[1].matchAll(/'([^']+)'/g)].map((match) => match[1]);
  assert.deepEqual(labels, DOCUMENT_TYPES);
});
