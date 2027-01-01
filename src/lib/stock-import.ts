import { CATEGORIES } from "./constants.ts";
import type { Medicine, MedicineInput, StockStatus } from "./types";
import { parsePrice } from "./utils.ts";

const COLUMN_ALIASES = {
  name: [
    "name",
    "medicine",
    "medicine_name",
    "brand",
    "brand_name",
    "drug",
    "drug_name",
    "product",
    "product_name",
    "item",
    "item_name",
    "particulars",
  ],
  genericName: [
    "generic_name",
    "generic",
    "genericname",
    "salt",
    "salt_name",
    "salt_composition",
    "composition",
    "molecule",
  ],
  manufacturer: [
    "manufacturer",
    "company",
    "manufacturer_name",
    "mfg",
    "mfg_company",
    "maker",
    "brand_owner",
  ],
  packSize: [
    "pack_size",
    "pack",
    "size",
    "packsize",
    "packing",
    "package_size",
  ],
  category: ["category", "group", "therapeutic_group", "segment"],
  // Billing software exports a quantity instead of a status.
  status: [
    "status",
    "stock_status",
    "availability",
    "stock",
    "closing_stock",
    "current_stock",
    "quantity",
    "qty",
    "balance",
  ],
  prescriptionRequired: [
    "prescription_required",
    "prescription",
    "rx",
    "rx_required",
    "schedule_h",
  ],
  purchasePrice: [
    "purchase_price",
    "purchase_rate",
    "pur_rate",
    "p_rate",
    "ptr",
    "cost_price",
    "cost",
  ],
  salePrice: [
    "sale_price",
    "sale_rate",
    "selling_price",
    "selling_rate",
    "s_rate",
    "ptc",
  ],
} satisfies Record<string, string[]>;

type ColumnKey = keyof typeof COLUMN_ALIASES;

/** A row with an id updates that medicine; one without is added. */
export type StockRow = MedicineInput & { id?: string };

export interface StockFile {
  rows: StockRow[];
  errors: string[];
  /** Medicines on the website that the file doesn't mention. */
  missing: Medicine[];
}

function normalizeHeader(value: unknown) {
  return toText(value)
    .replace(/^\uFEFF/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/** Excel turns text like "10-12" into a date; that is never what was typed. */
function toText(value: unknown) {
  return value == null || value instanceof Date ? "" : String(value).trim();
}

const sameText = (value: string) =>
  value.trim().toLowerCase().replace(/\s+/g, " ");

function parseStatus(value: string): StockStatus {
  const quantity = Number(value.replaceAll(",", ""));
  if (value.trim() && !Number.isNaN(quantity)) {
    return quantity > 0 ? "in_stock" : "out_of_stock";
  }
  const normalized = value.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (!normalized) return "in_stock";
  if (
    normalized.includes("out") ||
    normalized === "no" ||
    normalized === "unavailable" ||
    normalized === "not_available"
  ) {
    return "out_of_stock";
  }
  if (
    normalized.includes("low") ||
    normalized.includes("limited") ||
    normalized === "few"
  ) {
    return "low_stock";
  }
  return "in_stock";
}

function parseBoolean(value: string) {
  const normalized = value.trim().toLowerCase();
  return ["yes", "y", "true", "1", "required", "rx"].includes(normalized);
}

function parseCategory(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "Fever & Pain";
  const matched = CATEGORIES.find(
    (category) => category.toLowerCase() === trimmed.toLowerCase(),
  );
  return matched ?? trimmed;
}

function findColumns(row: unknown[]) {
  const headers = row.map(normalizeHeader);
  const columns: Partial<Record<ColumnKey, number>> = {};
  for (const key of Object.keys(COLUMN_ALIASES) as ColumnKey[]) {
    const alias = COLUMN_ALIASES[key].find((item) => headers.includes(item));
    if (alias) columns[key] = headers.indexOf(alias);
  }
  return columns;
}

/**
 * Reads a weekly stock sheet against the current list. Blank cells and missing
 * columns keep what the website already has.
 */
export function readStockTable(
  table: unknown[][],
  current: Medicine[],
  showPrices: boolean,
): StockFile {
  // Billing software often puts the shop name above the headings.
  const headerIndex = table.slice(0, 20).findIndex((row) => {
    const found = findColumns(row);
    return found.name !== undefined && Object.keys(found).length > 1;
  });
  if (headerIndex < 0) {
    return {
      rows: [],
      missing: [],
      errors: [
        "We couldn't find the column headings. The file needs a 'Name' column and at least one more, as in the file you can download above.",
      ],
    };
  }

  const columns = findColumns(table[headerIndex]);
  const byName = new Map<string, Medicine[]>();
  for (const medicine of current) {
    const key = sameText(medicine.name);
    byName.set(key, [...(byName.get(key) ?? []), medicine]);
  }

  const rows: StockRow[] = [];
  const errors: string[] = [];
  const seen = new Map<string, StockRow>();
  const used = new Set<string>();
  const mentioned = new Set<string>();

  table.slice(headerIndex + 1).forEach((cells, index) => {
    const rowNumber = headerIndex + index + 2;
    const valueOf = (key: ColumnKey) => {
      const column = columns[key];
      return column === undefined ? "" : toText(cells[column]);
    };

    const name = valueOf("name");
    if (!name) {
      if (valueOf("genericName") || valueOf("packSize")) {
        errors.push(`Row ${rowNumber}: medicine name is missing.`);
      }
      return;
    }

    const packSize = valueOf("packSize");
    const matches = (byName.get(sameText(name)) ?? []).filter(
      (item) => !packSize || sameText(item.packSize) === sameText(packSize),
    );
    // Even a row with a mistake shows the medicine is in the file.
    matches.forEach((item) => mentioned.add(item.id));
    if (!packSize && matches.length > 1) {
      errors.push(
        `Row ${rowNumber}: ${name} is listed in more than one pack size. Add the pack size.`,
      );
      return;
    }
    const existing = matches.find((item) => !used.has(item.id));

    const status = valueOf("status");
    const key = `${sameText(name)}|${sameText(packSize || matches[0]?.packSize || "")}`;
    const earlier = seen.get(key);
    if (earlier && !existing) {
      // One row per batch: any batch in stock means the medicine is in stock.
      if (status && earlier.status === "out_of_stock") {
        earlier.status = parseStatus(status);
      }
      errors.push(`Row ${rowNumber}: ${name} is repeated, so it was combined with the earlier row.`);
      return;
    }

    const genericName = valueOf("genericName") || existing?.genericName;
    if (!genericName || !(packSize || existing)) {
      errors.push(
        `Row ${rowNumber}: ${name} is new, so it needs a ${genericName ? "pack size" : "generic name"}.`,
      );
      return;
    }

    // Prices are public, so a shop outside a hospital never uploads them.
    const purchasePrice = showPrices ? parsePrice(valueOf("purchasePrice")) : null;
    const salePrice = showPrices ? parsePrice(valueOf("salePrice")) : null;
    if (Number.isNaN(purchasePrice) || Number.isNaN(salePrice)) {
      errors.push(`Row ${rowNumber}: a price for ${name} is not a valid amount.`);
      return;
    }

    const category = valueOf("category");
    const prescription = valueOf("prescriptionRequired");
    const row: StockRow = {
      id: existing?.id,
      name: existing?.name ?? name,
      genericName,
      manufacturer: valueOf("manufacturer") || existing?.manufacturer || "",
      packSize: existing?.packSize || packSize,
      category: category || !existing ? parseCategory(category) : existing.category,
      status: status || !existing ? parseStatus(status) : existing.status,
      prescriptionRequired:
        prescription || !existing
          ? parseBoolean(prescription)
          : existing.prescriptionRequired,
      purchasePrice: purchasePrice ?? existing?.purchasePrice ?? null,
      salePrice: salePrice ?? existing?.salePrice ?? null,
    };
    if (existing) used.add(existing.id);
    seen.set(key, row);
    rows.push(row);
  });

  return { rows, errors, missing: current.filter((item) => !mentioned.has(item.id)) };
}

const YES_NO = { true: "Yes", false: "No" } as const;
const STATUS_TEXT: Record<StockStatus, string> = {
  in_stock: "In stock",
  low_stock: "Low stock",
  out_of_stock: "Out of stock",
};

/** The sheet owners download, edit and upload again. */
export function toStockTable(medicines: MedicineInput[], showPrices: boolean) {
  return [
    [
      "Name",
      "Generic name",
      "Manufacturer",
      "Pack size",
      "Category",
      "Status",
      "Prescription required",
      ...(showPrices ? ["Purchase price", "Sale price"] : []),
    ],
    ...medicines.map((item) => [
      item.name,
      item.genericName,
      item.manufacturer,
      item.packSize,
      item.category,
      STATUS_TEXT[item.status],
      YES_NO[`${item.prescriptionRequired}`],
      ...(showPrices ? [item.purchasePrice ?? null, item.salePrice ?? null] : []),
    ]),
  ];
}
