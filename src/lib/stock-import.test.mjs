import assert from "node:assert/strict";
import test from "node:test";
import { readSheet } from "read-excel-file/node";
import writeExcelFile from "write-excel-file/node";
import { createSeedPharmacy } from "./seed.ts";
import { readStockTable, toStockTable } from "./stock-import.ts";

const base = {
  genericName: "Salt", manufacturer: "Cipla", packSize: "10 tablets", category: "Skin Care",
  status: "in_stock", quantity: 30, prescriptionRequired: true, purchasePrice: 10, salePrice: 12,
};
const current = [
  { ...base, id: "a", name: "Alpha" },
  { ...base, id: "b", name: "Beta" },
  { ...base, id: "b2", name: "Beta", packSize: "20 tablets" },
  { ...base, id: "z", name: "Zeta" },
];

test("a downloaded Excel file uploads back without changing anything", async () => {
  const { medicines } = createSeedPharmacy();
  const buffer = await writeExcelFile(toStockTable(medicines)).toBuffer();
  const file = readStockTable(await readSheet(buffer), medicines);
  assert.deepEqual(file, { rows: medicines, errors: [], missing: [] });
});

test("rows update matches, add new medicines and report the rest", () => {
  const { rows, errors, missing } = readStockTable([
    ["City Hospital Pharmacy"],
    [],
    ["Item Name", "Pack", "Salt", "Closing Stock", "Purchase Rate (₹)", "S.Rate"],
    [" alpha ", null, null, 0, 11.5, null],
    ["Alpha", null, null, 40, null, null],
    ["Beta", null, null, 5, null, null],
    ["Beta", "20 Tablets", null, 5, "abc", null],
    ["Gamma", "5 tablets", "G", 3, 1, 2],
    ["Delta", "5 tablets", null, 3, 1, 2],
  ], current);
  assert.deepEqual(rows[0], { ...current[0], quantity: 40, purchasePrice: 11.5 });
  assert.equal(rows[1].name, "Gamma");
  assert.equal(rows[1].id, undefined);
  assert.equal(rows.length, 2);
  assert.deepEqual(errors.map((error) => error.match(/^Row \d+/)[0]), ["Row 5", "Row 6", "Row 7", "Row 9"]);
  assert.deepEqual(missing.map((item) => item.id), ["z"]);
});

test("status and quantity never disagree", () => {
  const out = { ...base, id: "o", name: "Omega", status: "out_of_stock", quantity: null };
  const read = (name, status, quantity, heading = "Quantity (packs)") => {
    const { rows, errors } = readStockTable([["Name", "Status", heading], [name, status, quantity]], [...current, out]);
    return errors.length ? "error" : [rows[0].status, rows[0].quantity];
  };
  assert.deepEqual(read("Alpha", "In stock", null), ["in_stock", 30]);
  assert.deepEqual(read("Alpha", "In stock", 12.5), ["in_stock", 12.5]);
  assert.deepEqual(read("Alpha", "Out of stock", 30), ["out_of_stock", null]);
  assert.deepEqual(read("Alpha", "In stock", 0), ["out_of_stock", null]);
  assert.deepEqual(read("Alpha", null, -3, "Closing Stock"), ["out_of_stock", null]);
  assert.deepEqual(read("Omega", "Out of stock", 20), ["in_stock", 20]);
  assert.deepEqual(read("Omega", "In stock", null), ["in_stock", null]);
  assert.deepEqual(read("Alpha", 7, null), ["in_stock", 7]);
  assert.equal(read("Alpha", "In stock", "ten"), "error");

  const batches = readStockTable([["Name", "Qty"], ["Alpha", 5], ["Alpha", 0], ["Alpha", 7]], current);
  assert.equal(batches.rows[0].quantity, 12);
});

test("any pharmacy can import a purchase price without a sale price", () => {
  const table = [["Name", "Pack size", "Generic name", "PTR", "Status"], ["New", "1", "S", 5, "out of stock"]];
  const [row] = readStockTable(table, []).rows;
  assert.equal(row.purchasePrice, 5);
  assert.equal(row.salePrice, null);
  assert.equal(row.status, "out_of_stock");
  assert.equal(readStockTable([["Hello"]], []).errors.length, 1);
});
