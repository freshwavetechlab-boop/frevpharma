import { CATEGORIES } from "./constants.ts";
import { fillTemplate, type Translate } from "./i18n.ts";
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
  status: [
    "status",
    "stock_status",
    "availability",
    "stock",
  ],
  // Billing software exports a quantity instead of a status.
  quantity: [
    "quantity",
    "quantity_packs",
    "qty",
    "closing_stock",
    "closing_qty",
    "current_stock",
    "stock_qty",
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
  return "in_stock";
}

const isNumber = (value: string) => /^-?\s*[\d,.]+$/.test(value);

/** Packs in stock; billing software shows oversold items as a minus. */
function parseQuantity(value: string) {
  return value.startsWith("-") && isNumber(value) ? 0 : parsePrice(value);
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
  t: Translate = fillTemplate,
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
        t("We couldn't find the column headings. The file needs a 'Name' column and at least one more, as in the file you can download above."),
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
  const seen = new Map<string, { row: StockRow; counted: boolean }>();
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
        errors.push(t("Row {row}: medicine name is missing.", { row: rowNumber }));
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
        t("Row {row}: {name} is listed in more than one pack size. Add the pack size.", { row: rowNumber, name }),
      );
      return;
    }
    const existing = matches.find((item) => !used.has(item.id));

    // A "Stock" column can hold either words or a number.
    const statusCell = valueOf("status");
    const statusText = isNumber(statusCell) ? "" : statusCell;
    const quantity = parseQuantity(
      valueOf("quantity") || (statusText ? "" : statusCell),
    );
    if (Number.isNaN(quantity)) {
      errors.push(t("Row {row}: the quantity for {name} is not a valid number.", { row: rowNumber, name }));
      return;
    }
    const key = `${sameText(name)}|${sameText(packSize || matches[0]?.packSize || "")}`;
    const earlier = seen.get(key);
    if (earlier && !existing) {
      // One row per batch: the batches add up.
      if (quantity) {
        const sum = (earlier.counted ? (earlier.row.quantity ?? 0) : 0) + quantity;
        earlier.row.quantity = Math.round(sum * 100) / 100;
        earlier.row.status = "in_stock";
        earlier.counted = true;
      } else if (statusText && earlier.row.status === "out_of_stock") {
        earlier.row.status = parseStatus(statusText);
      }
      errors.push(t("Row {row}: {name} is repeated, so it was combined with the earlier row.", { row: rowNumber, name }));
      return;
    }

    const genericName = valueOf("genericName") || existing?.genericName;
    if (!genericName || !(packSize || existing)) {
      errors.push(
        t(
          genericName
            ? "Row {row}: {name} is new, so it needs a pack size."
            : "Row {row}: {name} is new, so it needs a generic name.",
          { row: rowNumber, name },
        ),
      );
      return;
    }

    // Prices are public, so a shop outside a hospital never uploads them.
    const purchasePrice = showPrices ? parsePrice(valueOf("purchasePrice")) : null;
    const salePrice = showPrices ? parsePrice(valueOf("salePrice")) : null;
    if (Number.isNaN(purchasePrice) || Number.isNaN(salePrice)) {
      errors.push(t("Row {row}: a price for {name} is not a valid amount.", { row: rowNumber, name }));
      return;
    }

    let status =
      statusText || !existing ? parseStatus(statusText) : existing.status;
    // The quantity decides, unless the owner just changed the status to out.
    if (quantity === 0) status = "out_of_stock";
    else if (quantity && !(status === "out_of_stock" && existing?.status === "in_stock")) {
      status = "in_stock";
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
      status,
      quantity:
        status === "in_stock" ? (quantity ?? existing?.quantity ?? null) : null,
      prescriptionRequired:
        prescription || !existing
          ? parseBoolean(prescription)
          : existing.prescriptionRequired,
      purchasePrice: purchasePrice ?? existing?.purchasePrice ?? null,
      salePrice: salePrice ?? existing?.salePrice ?? null,
    };
    if (existing) used.add(existing.id);
    seen.set(key, { row, counted: quantity != null });
    rows.push(row);
  });

  return { rows, errors, missing: current.filter((item) => !mentioned.has(item.id)) };
}

const YES_NO = { true: "Yes", false: "No" } as const;
const STATUS_TEXT: Record<StockStatus, string> = {
  in_stock: "In stock",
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
      "Quantity (packs)",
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
      item.quantity,
      YES_NO[`${item.prescriptionRequired}`],
      ...(showPrices ? [item.purchasePrice ?? null, item.salePrice ?? null] : []),
    ]),
  ];
}
