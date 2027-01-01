"use client";

import { useRef, useState } from "react";
import Papa from "papaparse";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { Modal } from "@/components/ui/modal";
import { Spinner } from "@/components/ui/loader";
import { STATUS_META } from "@/lib/constants";
import { todayInIndia } from "@/lib/dates";
import {
  readStockTable,
  toStockTable,
  type StockFile,
  type StockRow,
} from "@/lib/stock-import";
import type { MedicineInput, Pharmacy } from "@/lib/types";
import { cn, formatPrice } from "@/lib/utils";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

const EXAMPLE: MedicineInput = {
  name: "Paracetamol 500 mg",
  genericName: "Paracetamol 500 mg",
  manufacturer: "ABC Pharma",
  packSize: "15 tablets",
  category: "Fever & Pain",
  status: "in_stock",
  quantity: 40,
  prescriptionRequired: false,
  purchasePrice: 12.5,
  salePrice: 16,
};

async function readTable(file: File): Promise<unknown[][]> {
  if (file.name.toLowerCase().endsWith(".csv")) {
    return Papa.parse<string[]>(await file.text(), { skipEmptyLines: false })
      .data;
  }
  const { readSheet } = await import("read-excel-file/browser");
  return readSheet(file);
}

async function downloadStock({ medicines, inHospital, slug }: Pharmacy) {
  const { default: writeExcelFile } = await import("write-excel-file/browser");
  const [headings, ...rows] = toStockTable(
    medicines.length ? medicines : [EXAMPLE],
    inHospital,
  );
  await writeExcelFile(
    [
      headings.map((value) => ({ value: String(value), fontWeight: "bold" as const })),
      ...rows,
    ],
    {
      stickyRowsCount: 1,
      columns: [28, 40, 28, 20, 24, 14, 18, 22, 16, 16]
        .slice(0, headings.length)
        .map((width) => ({ width })),
    },
  ).toFile(`stock-${slug}-${todayInIndia()}.xlsx`);
}

interface StockImportProps {
  open: boolean;
  pharmacy: Pharmacy;
  onClose: () => void;
  onImport: (rows: StockRow[]) => Promise<void>;
}

/**
 * Mounts a fresh dialog every time it opens, so the selected file and
 * validation state never leak between imports.
 */
export function StockImportModal({ open, ...props }: StockImportProps) {
  if (!open) return null;
  return <StockImportDialog {...props} />;
}

function StockImportDialog({
  pharmacy,
  onClose,
  onImport,
}: Omit<StockImportProps, "open">) {
  const { t } = useLanguage();
  const inputRef = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<StockFile | null>(null);
  const [markMissing, setMarkMissing] = useState(false);
  const [fileName, setFileName] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const showPrices = pharmacy.inHospital;
  const previewRows = parsed?.rows.slice(0, 5) ?? [];
  const updateCount = parsed?.rows.filter((row) => row.id).length ?? 0;
  const newCount = (parsed?.rows.length ?? 0) - updateCount;

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setFileError(null);
    setImportError(null);
    setParsed(null);
    setMarkMissing(false);
    setFileName(file.name);

    if (!/\.(xlsx|csv)$/i.test(file.name)) {
      setFileError(
        /\.xls$/i.test(file.name)
          ? "This is an old Excel format. Open it in Excel, choose Save As, pick Excel Workbook (.xlsx), and upload that file."
          : "Please choose an Excel (.xlsx) or CSV file.",
      );
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError("That file is larger than 5 MB. Remove photos or extra sheets from it.");
      return;
    }

    try {
      setParsed(
        readStockTable(await readTable(file), pharmacy.medicines, showPrices, t),
      );
    } catch {
      setFileError(
        "We couldn't read that file. Open it in Excel, save it as .xlsx and try again.",
      );
    }
  };

  const handleDownload = async () => {
    setFileError(null);
    try {
      await downloadStock(pharmacy);
    } catch {
      setFileError("Could not create the Excel file. Please try again.");
    }
  };

  const handleImport = async () => {
    if (!parsed || parsed.rows.length === 0) return;
    setImporting(true);
    setImportError(null);
    try {
      await onImport([
        ...parsed.rows,
        ...(markMissing
          ? parsed.missing.map((item) => ({
              ...item,
              status: "out_of_stock" as const,
            }))
          : []),
      ]);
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
      title={t("Weekly stock update")}
      description={t("Update your whole stock list from one Excel file.")}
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
            {t("Cancel")}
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
                {t("Updating…")}
              </>
            ) : (
              <>
                <Upload className="size-4" />
                {parsed && parsed.rows.length > 0
                  ? t("Save medicines ({count})", { count: parsed.rows.length })
                  : t("Save stock")}
              </>
            )}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="rounded-2xl border border-brand-950/8 bg-paper-50/70 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="text-[13px] leading-6 text-brand-950/70">
              <ol className="list-inside list-decimal">
                <li>
                  {pharmacy.medicines.length
                    ? t("Download your current stock as an Excel file.")
                    : t("Download the Excel file. It has one example row to replace.")}
                </li>
                <li>
                  {showPrices
                    ? t("Change status, quantity or prices, and add new medicines at the bottom.")
                    : t("Change status or quantity, and add new medicines at the bottom.")}
                </li>
                <li>{t("Upload it here. Blank cells keep what you already have.")}</li>
              </ol>
              <p className="mt-2 text-[12px] leading-5 text-brand-950/60">
                {t("A stock report from your billing software also works if it has the medicine name and quantity. Zero means out of stock.")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                void handleDownload();
              }}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-brand-950/10 bg-white px-3.5 text-xs font-extrabold text-brand-900 shadow-sm transition hover:bg-paper-50 focus-visible:outline-2 focus-visible:outline-brand-500"
            >
              <Download className="size-4 text-brand-600" />
              {t("Download Excel")}
            </button>
          </div>
        </div>

        <div>
          <input
            ref={inputRef}
            id="stock-file-input"
            type="file"
            accept=".xlsx,.csv"
            className="sr-only"
            onChange={(event) => {
              void handleFile(event.target.files?.[0]);
            }}
          />
          <label
            htmlFor="stock-file-input"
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
              {fileName ? t("Choose a different file") : t("Choose an Excel file")}
            </span>
            <span className="mt-1 text-[11.5px] text-brand-950/45">
              {t("or drag and drop it here · .xlsx or .csv, up to 5 MB")}
            </span>
          </label>

          {fileError ? (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2.5 rounded-2xl bg-rose-50 px-3.5 py-3 text-[12.5px] font-semibold leading-5 text-rose-700 ring-1 ring-inset ring-rose-600/10"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <p className="flex-1">{t(fileError)}</p>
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
                {t("{updated} updated · {added} new", { updated: updateCount, added: newCount })}
              </span>
              {parsed.errors.length > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-[10.5px] font-extrabold text-rose-700 ring-1 ring-inset ring-rose-600/15">
                  <AlertCircle className="size-3" />
                  {t("{count} to check", { count: parsed.errors.length })}
                </span>
              ) : null}
              <button
                type="button"
                onClick={clearFile}
                disabled={importing}
                aria-label={t("Remove selected file")}
                className="grid size-7 place-items-center rounded-lg text-brand-950/40 transition hover:bg-white hover:text-brand-950 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-brand-500"
              >
                <X className="size-4" />
              </button>
            </div>

            {parsed.errors.length > 0 ? (
              <div className="rounded-2xl border border-amber-600/15 bg-amber-50/70 p-3.5">
                <p className="flex items-center gap-2 text-xs font-extrabold text-amber-900">
                  <AlertCircle className="size-4 shrink-0" />
                  {t("Rows to check")}
                </p>
                <ul className="mt-2 space-y-1 text-[11.5px] leading-5 text-amber-900/75">
                  {parsed.errors.slice(0, 6).map((error, index) => (
                    <li key={`${error}-${index}`}>• {error}</li>
                  ))}
                  {parsed.errors.length > 6 ? (
                    <li>• {t("…and {count} more.", { count: parsed.errors.length - 6 })}</li>
                  ) : null}
                </ul>
              </div>
            ) : null}

            {parsed.rows.length > 0 && parsed.missing.length > 0 ? (
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-brand-950/10 bg-paper-50/60 p-4">
                <input
                  type="checkbox"
                  checked={markMissing}
                  onChange={(event) => setMarkMissing(event.target.checked)}
                  className="mt-0.5 size-5 shrink-0 accent-brand-700"
                />
                <span className="text-[13px] leading-5 text-brand-950/70">
                  <span className="block font-extrabold text-brand-950">
                    {t("Mark medicines missing from this file as out of stock")}
                  </span>
                  {t("Not in this file: {count}. Leave this off to keep them unchanged.", { count: parsed.missing.length })}
                </span>
              </label>
            ) : null}

            {previewRows.length > 0 ? (
              <div>
                <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-brand-950/40">
                  {parsed.rows.length > previewRows.length
                    ? t("Preview (first {shown} of {total})", {
                        shown: previewRows.length,
                        total: parsed.rows.length,
                      })
                    : t("Preview")}
                </p>
                <div className="overflow-x-auto rounded-2xl border border-brand-950/8">
                  <table className="w-full min-w-[560px] border-collapse text-left">
                    <thead>
                      <tr className="bg-paper-50 text-[10px] font-extrabold uppercase tracking-[0.1em] text-brand-950/40">
                        <th className="px-3.5 py-2.5">{t("Medicine")}</th>
                        <th className="px-3.5 py-2.5">{t("Salt")}</th>
                        <th className="px-3.5 py-2.5">{t("Pack")}</th>
                        {showPrices ? (
                          <>
                            <th className="px-3.5 py-2.5">{t("Purchase")}</th>
                            <th className="px-3.5 py-2.5">{t("Sale")}</th>
                          </>
                        ) : null}
                        <th className="px-3.5 py-2.5">{t("Quantity")}</th>
                        <th className="px-3.5 py-2.5">{t("Status")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-950/6">
                      {previewRows.map((row, index) => (
                        <tr key={`${row.name}-${index}`} className="text-[12px]">
                          <td className="px-3.5 py-3 font-extrabold text-brand-950">
                            {row.name}
                            {row.id ? null : (
                              <span className="ml-2 rounded-md bg-brand-50 px-1.5 py-0.5 text-[11px] text-brand-700">
                                {t("New")}
                              </span>
                            )}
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
                                    {price == null ? t("Missing") : formatPrice(price)}
                                  </td>
                                ),
                              )
                            : null}
                          <td className="px-3.5 py-3 tabular-nums text-brand-950/70">
                            {row.quantity?.toLocaleString("en-IN") ?? "—"}
                          </td>
                          <td className="px-3.5 py-3">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-1 text-[10.5px] font-extrabold",
                                STATUS_META[row.status].badge,
                              )}
                            >
                              <span
                                className={cn(
                                  "size-1.5 rounded-full",
                                  STATUS_META[row.status].dot,
                                )}
                              />
                              {t(STATUS_META[row.status].label)}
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
                {t("No valid medicine rows were found. Fix the issues above and upload the file again.")}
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
            <p>{t(importError)}</p>
          </div>
        ) : null}

        <p className="text-[11.5px] leading-5 text-brand-950/40">
          {t("Saving the file refreshes the stock “last updated” date shown on your public page.")}
        </p>
      </div>
    </Modal>
  );
}
