"use client";

import { useMemo, useRef, useState } from "react";
import Papa from "papaparse";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Spinner } from "@/components/ui/loader";
import { CATEGORIES, STATUS_META } from "@/lib/constants";
import type { MedicineInput, StockStatus } from "@/lib/types";
import { cn, formatPrice, parsePrice } from "@/lib/utils";

const MAX_FILE_BYTES = 1.5 * 1024 * 1024;

const COLUMN_ALIASES: Record<string, string[]> = {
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
  status: ["status", "stock", "stock_status", "availability"],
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
    "ptr",
    "cost_price",
    "cost",
  ],
  salePrice: [
    "sale_price",
    "sale_rate",
    "selling_price",
    "selling_rate",
    "ptc",
  ],
};

type ColumnKey = keyof typeof COLUMN_ALIASES;

interface ParsedCsv {
  rows: MedicineInput[];
  errors: string[];
  totalRows: number;
}

function normalizeHeader(value: string) {
  return value
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function parseStatus(value: string): StockStatus {
  const normalized = value.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (!normalized) return "in_stock";
  if (
    normalized.includes("out") ||
    normalized === "no" ||
    normalized === "0" ||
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

function parseStockCsv(text: string, showPrices: boolean): ParsedCsv {
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: normalizeHeader,
  });

  const headers = (parsed.meta.fields ?? []).map(normalizeHeader);
  const columnFor = (key: ColumnKey) =>
    COLUMN_ALIASES[key].find((alias) => headers.includes(alias));

  const nameColumn = columnFor("name");
  if (!nameColumn) {
    return {
      rows: [],
      totalRows: 0,
      errors: [
        "The CSV needs a 'name' column. Download the template below to see the expected format.",
      ],
    };
  }

  const headerErrors: string[] = [];
  const quoteError = parsed.errors.find((error) => error.type === "Quotes");
  if (quoteError) {
    headerErrors.push(`CSV format issue: ${quoteError.message}`);
  }

  const columns: Partial<Record<ColumnKey, string>> = {};
  (Object.keys(COLUMN_ALIASES) as ColumnKey[]).forEach((key) => {
    const column = columnFor(key);
    if (column) columns[key] = column;
  });

  const valueOf = (row: Record<string, string>, key: ColumnKey) => {
    const column = columns[key];
    return column ? String(row[column] ?? "").trim() : "";
  };

  const rows: MedicineInput[] = [];
  const errors = [...headerErrors];

  parsed.data.forEach((row, index) => {
    const rowNumber = index + 2;
    const name = valueOf(row, "name");
    const genericName = valueOf(row, "genericName");
    const packSize = valueOf(row, "packSize");

    if (!name && !genericName && !packSize) return;

    if (!name) {
      errors.push(`Row ${rowNumber}: medicine name is missing.`);
      return;
    }
    if (!genericName) {
      errors.push(`Row ${rowNumber}: generic name / salt is missing.`);
      return;
    }
    if (!packSize) {
      errors.push(`Row ${rowNumber}: pack size is missing.`);
      return;
    }

    // Prices are public, so a shop outside a hospital never uploads them.
    const purchasePrice = showPrices
      ? parsePrice(valueOf(row, "purchasePrice"))
      : null;
    const salePrice = showPrices ? parsePrice(valueOf(row, "salePrice")) : null;
    if (Number.isNaN(purchasePrice) || Number.isNaN(salePrice)) {
      errors.push(`Row ${rowNumber}: a price is not a valid amount.`);
      return;
    }

    rows.push({
      name,
      genericName,
      manufacturer: valueOf(row, "manufacturer"),
      packSize,
      category: parseCategory(valueOf(row, "category")),
      status: parseStatus(valueOf(row, "status")),
      prescriptionRequired: parseBoolean(valueOf(row, "prescriptionRequired")),
      purchasePrice,
      salePrice,
    });
  });

  const totalRows = parsed.data.filter((row) =>
    Object.values(row).some((value) => String(value ?? "").trim() !== ""),
  ).length;

  return { rows, errors, totalRows };
}

function downloadTemplate(showPrices: boolean) {
  const csv = [
    ["name,generic_name,manufacturer,pack_size,category,status,prescription_required", "purchase_price,sale_price"],
    ["Paracetamol 500 mg,Paracetamol 500 mg,ABC Pharma,15 tablets,Fever & Pain,in_stock,no", "12.50,16"],
    ["Cetirizine 10 mg,Cetirizine 10 mg,XYZ Labs,10 tablets,Respiratory,low_stock,no", "14,18.50"],
  ]
    .map(([row, prices]) => (showPrices ? `${row},${prices}` : row))
    .join("\n");

  const blob = new Blob([`\uFEFF${csv}\n`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "frevopharma-stock-template.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

interface CsvImportProps {
  open: boolean;
  showPrices: boolean;
  onClose: () => void;
  onImport: (rows: MedicineInput[]) => Promise<void>;
}

/**
 * Mounts a fresh dialog every time it opens, so the selected file and
 * validation state never leak between imports.
 */
export function CsvImportModal({ open, ...props }: CsvImportProps) {
  if (!open) return null;
  return <CsvImportDialog {...props} />;
}

function CsvImportDialog({
  showPrices,
  onClose,
  onImport,
}: Omit<CsvImportProps, "open">) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<ParsedCsv | null>(null);
  const [fileName, setFileName] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const previewRows = useMemo(
    () => (parsed ? parsed.rows.slice(0, 5) : []),
    [parsed],
  );

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setFileError(null);
    setImportError(null);
    setParsed(null);
    setFileName(file.name);

    if (!file.name.toLowerCase().endsWith(".csv") && file.type !== "text/csv") {
      setFileError("Please choose a .csv file.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError("That file is larger than 1.5 MB. Split it into smaller files.");
      return;
    }

    try {
      const text = await file.text();
      if (!text.trim()) {
        setFileError("That file is empty.");
        return;
      }
      setParsed(parseStockCsv(text, showPrices));
    } catch {
      setFileError("We couldn't read that file. Save it as a CSV and try again.");
    }
  };

  const handleImport = async () => {
    if (!parsed || parsed.rows.length === 0) return;
    setImporting(true);
    setImportError(null);
    try {
      await onImport(parsed.rows);
    } catch (error) {
      setImportError(
        error instanceof Error
          ? error.message
          : "Could not import the file. Please try again.",
      );
      setImporting(false);
    }
  };

  const handleClose = () => {
    if (!importing) onClose();
  };

  const clearFile = () => {
    setParsed(null);
    setFileName("");
    setFileError(null);
    setImportError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <Modal
      open
      onClose={handleClose}
      title="Import medicine stock"
      description="Upload a CSV with one medicine per row. Existing medicines are kept; valid rows are added to your list."
      size="lg"
      closeOnBackdrop={!importing}
      footer={
        <>
          <button
            type="button"
            onClick={handleClose}
            disabled={importing}
            className="inline-flex h-11 items-center justify-center rounded-2xl border border-brand-950/10 bg-white px-5 text-sm font-extrabold text-brand-900 transition hover:bg-paper-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-brand-500"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              void handleImport();
            }}
            disabled={importing || !parsed || parsed.rows.length === 0}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-brand-800 px-5 text-sm font-extrabold text-white shadow-[0_16px_30px_-16px_rgba(16,28,70,0.75)] transition hover:bg-brand-900 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            {importing ? (
              <>
                <Spinner className="size-4" />
                Importing…
              </>
            ) : (
              <>
                <Upload className="size-4" />
                {parsed && parsed.rows.length > 0
                  ? `Import ${parsed.rows.length} medicine${parsed.rows.length === 1 ? "" : "s"}`
                  : "Import medicines"}
              </>
            )}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="rounded-2xl border border-brand-950/8 bg-paper-50/70 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-extrabold text-brand-950">
                CSV format
              </p>
              <p className="mt-1 text-[11.5px] leading-5 text-brand-950/50">
                Required columns:{" "}
                <code className="rounded bg-white px-1.5 py-0.5 text-[10.5px] font-bold text-brand-800 ring-1 ring-inset ring-brand-950/8">
                  name
                </code>
                ,{" "}
                <code className="rounded bg-white px-1.5 py-0.5 text-[10.5px] font-bold text-brand-800 ring-1 ring-inset ring-brand-950/8">
                  generic_name
                </code>
                ,{" "}
                <code className="rounded bg-white px-1.5 py-0.5 text-[10.5px] font-bold text-brand-800 ring-1 ring-inset ring-brand-950/8">
                  pack_size
                </code>
                . Optional:{" "}
                <code className="rounded bg-white px-1.5 py-0.5 text-[10.5px] font-bold text-brand-800 ring-1 ring-inset ring-brand-950/8">
                  manufacturer
                </code>
                ,{" "}
                <code className="rounded bg-white px-1.5 py-0.5 text-[10.5px] font-bold text-brand-800 ring-1 ring-inset ring-brand-950/8">
                  category
                </code>
                ,{" "}
                <code className="rounded bg-white px-1.5 py-0.5 text-[10.5px] font-bold text-brand-800 ring-1 ring-inset ring-brand-950/8">
                  status
                </code>
                ,{" "}
                <code className="rounded bg-white px-1.5 py-0.5 text-[10.5px] font-bold text-brand-800 ring-1 ring-inset ring-brand-950/8">
                  prescription_required
                </code>
                .
              </p>
              <p className="mt-1.5 text-[11px] leading-5 text-brand-950/40">
                Status values: in_stock, low_stock, out_of_stock. Prescription:
                yes or no.
              </p>
              {showPrices ? (
                <p className="mt-1.5 text-[12px] font-semibold leading-5 text-brand-950/70">
                  Also add purchase_price and sale_price, in rupees per pack.
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => downloadTemplate(showPrices)}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-brand-950/10 bg-white px-3.5 text-xs font-extrabold text-brand-900 shadow-sm transition hover:bg-paper-50 focus-visible:outline-2 focus-visible:outline-brand-500"
            >
              <Download className="size-4 text-brand-600" />
              Download template
            </button>
          </div>
        </div>

        <div>
          <input
            ref={inputRef}
            id="csv-file-input"
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(event) => {
              void handleFile(event.target.files?.[0]);
            }}
          />
          <label
            htmlFor="csv-file-input"
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              void handleFile(event.dataTransfer.files?.[0]);
            }}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-5 py-7 text-center transition focus-within:ring-4 focus-within:ring-brand-500/15",
              dragging
                ? "border-brand-500 bg-brand-50"
                : "border-brand-950/15 bg-paper-50/40 hover:border-brand-500/50 hover:bg-brand-50/40",
            )}
          >
            <span className="grid size-11 place-items-center rounded-2xl bg-white text-brand-700 shadow-sm ring-1 ring-inset ring-brand-950/8">
              <FileSpreadsheet className="size-5" />
            </span>
            <span className="mt-3 text-[13px] font-extrabold text-brand-950">
              {fileName ? "Choose a different CSV file" : "Choose a CSV file"}
            </span>
            <span className="mt-1 text-[11.5px] text-brand-950/45">
              or drag and drop it here · up to 1.5 MB
            </span>
          </label>

          {fileError ? (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2.5 rounded-2xl bg-rose-50 px-3.5 py-3 text-[12.5px] font-semibold leading-5 text-rose-700 ring-1 ring-inset ring-rose-600/10"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <p className="flex-1">{fileError}</p>
            </div>
          ) : null}
        </div>

        {parsed ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5 rounded-2xl bg-paper-50 p-3.5 ring-1 ring-inset ring-brand-950/6">
              <FileSpreadsheet className="size-4 shrink-0 text-brand-600" />
              <p className="min-w-0 flex-1 truncate text-xs font-bold text-brand-950">
                {fileName}
              </p>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10.5px] font-extrabold text-emerald-700 ring-1 ring-inset ring-emerald-600/15">
                <CheckCircle2 className="size-3" />
                {parsed.rows.length} valid
              </span>
              {parsed.errors.length > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-[10.5px] font-extrabold text-rose-700 ring-1 ring-inset ring-rose-600/15">
                  <AlertCircle className="size-3" />
                  {parsed.errors.length} skipped
                </span>
              ) : null}
              <button
                type="button"
                onClick={clearFile}
                disabled={importing}
                aria-label="Remove selected file"
                className="grid size-7 place-items-center rounded-lg text-brand-950/40 transition hover:bg-white hover:text-brand-950 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-brand-500"
              >
                <X className="size-4" />
              </button>
            </div>

            {parsed.errors.length > 0 ? (
              <div className="rounded-2xl border border-amber-600/15 bg-amber-50/70 p-3.5">
                <p className="flex items-center gap-2 text-xs font-extrabold text-amber-900">
                  <AlertCircle className="size-4 shrink-0" />
                  Rows that won&apos;t be imported
                </p>
                <ul className="mt-2 space-y-1 text-[11.5px] leading-5 text-amber-900/75">
                  {parsed.errors.slice(0, 6).map((error, index) => (
                    <li key={`${error}-${index}`}>• {error}</li>
                  ))}
                  {parsed.errors.length > 6 ? (
                    <li>• …and {parsed.errors.length - 6} more.</li>
                  ) : null}
                </ul>
              </div>
            ) : null}

            {previewRows.length > 0 ? (
              <div>
                <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-brand-950/40">
                  Preview {parsed.rows.length > previewRows.length
                    ? `(first ${previewRows.length} of ${parsed.rows.length})`
                    : ""}
                </p>
                <div className="overflow-x-auto rounded-2xl border border-brand-950/8">
                  <table className="w-full min-w-[560px] border-collapse text-left">
                    <thead>
                      <tr className="bg-paper-50 text-[10px] font-extrabold uppercase tracking-[0.1em] text-brand-950/40">
                        <th className="px-3.5 py-2.5">Medicine</th>
                        <th className="px-3.5 py-2.5">Salt</th>
                        <th className="px-3.5 py-2.5">Pack</th>
                        {showPrices ? (
                          <>
                            <th className="px-3.5 py-2.5">Purchase</th>
                            <th className="px-3.5 py-2.5">Sale</th>
                          </>
                        ) : null}
                        <th className="px-3.5 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-950/6">
                      {previewRows.map((row, index) => (
                        <tr key={`${row.name}-${index}`} className="text-[12px]">
                          <td className="px-3.5 py-3 font-extrabold text-brand-950">
                            {row.name}
                          </td>
                          <td className="max-w-[190px] px-3.5 py-3 text-brand-950/55">
                            <span className="line-clamp-2">{row.genericName}</span>
                          </td>
                          <td className="px-3.5 py-3 text-brand-950/55">
                            {row.packSize}
                          </td>
                          {showPrices
                            ? [row.purchasePrice, row.salePrice].map(
                                (price, column) => (
                                  <td
                                    key={column}
                                    className="px-3.5 py-3 tabular-nums text-brand-950/70"
                                  >
                                    {price == null ? "Missing" : formatPrice(price)}
                                  </td>
                                ),
                              )
                            : null}
                          <td className="px-3.5 py-3">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10.5px] font-extrabold",
                                STATUS_META[row.status].badge,
                              )}
                            >
                              <span
                                className={cn(
                                  "size-1.5 rounded-full",
                                  STATUS_META[row.status].dot,
                                )}
                              />
                              {STATUS_META[row.status].label}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-brand-950/12 bg-paper-50/50 px-4 py-6 text-center text-[12.5px] leading-5 text-brand-950/50">
                No valid medicine rows were found. Fix the issues above and
                upload the file again.
              </div>
            )}
          </div>
        ) : null}

        {importError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl bg-rose-50 px-3.5 py-3 text-[12.5px] font-semibold leading-5 text-rose-700 ring-1 ring-inset ring-rose-600/10"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <p>{importError}</p>
          </div>
        ) : null}

        <p className="text-[11.5px] leading-5 text-brand-950/40">
          Importing medicines refreshes the stock &ldquo;last updated&rdquo; date
          shown on your public page.
        </p>
      </div>
    </Modal>
  );
}
