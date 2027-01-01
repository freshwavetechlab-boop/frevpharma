import assert from "node:assert/strict";
import test from "node:test";
import { readSheet } from "read-excel-file/node";
import writeExcelFile from "write-excel-file/node";
import { createSeedPharmacy } from "./seed.ts";
import { readStockTable, toStockTable } from "./stock-import.ts";

const base = {
  genericName: "Salt", manufacturer: "Cipla", packSize: "10 tablets", category: "Skin Care",
  status: "in_stock", prescriptionRequired: true, purchasePrice: 10, salePrice: 12,
};
const current = [
  { ...base, id: "a", name: "Alpha" },
  { ...base, id: "b", name: "Beta" },
  { ...base, id: "b2", name: "Beta", packSize: "20 tablets" },
  { ...base, id: "z", name: "Zeta" },
];

test("a downloaded Excel file uploads back without changing anything", async () => {
  const { medicines } = createSeedPharmacy();
  const buffer = await writeExcelFile(toStockTable(medicines, true)).toBuffer();
  const file = readStockTable(await readSheet(buffer), medicines, true);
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
  ], current, true);
  assert.deepEqual(rows[0], { ...current[0], purchasePrice: 11.5 });
  assert.equal(rows[1].name, "Gamma");
  assert.equal(rows[1].id, undefined);
  assert.equal(rows.length, 2);
  assert.deepEqual(errors.map((error) => error.match(/^Row \d+/)[0]), ["Row 5", "Row 6", "Row 7", "Row 9"]);
  assert.deepEqual(missing.map((item) => item.id), ["z"]);
});

test("a shop outside a hospital never uploads prices", () => {
  const table = [["Name", "Pack size", "Generic name", "PTR", "Status"], ["New", "1", "S", 5, "out of stock"]];
  const [row] = readStockTable(table, [], false).rows;
  assert.equal(row.purchasePrice, null);
  assert.equal(row.status, "out_of_stock");
  assert.equal(readStockTable([["Hello"]], [], false).errors.length, 1);
});
