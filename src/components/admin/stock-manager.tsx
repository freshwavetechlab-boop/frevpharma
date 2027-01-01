"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Pencil,
  Pill,
  Plus,
  Search,
  SearchX,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { T, useLanguage } from "@/components/providers/language-provider";
import { useApp } from "@/components/providers/app-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Spinner } from "@/components/ui/loader";
import { Modal } from "@/components/ui/modal";
import {
  CATEGORIES,
  STATUS_META,
  STOCK_STATUSES,
} from "@/lib/constants";
import type { StockRow } from "@/lib/stock-import";
import type { Medicine, MedicineInput, StockStatus } from "@/lib/types";
import {
  cn,
  formatDate,
  formatPrice,
  formatQuantity,
  getCounts,
  isPriceListed,
} from "@/lib/utils";
import { StockImportModal } from "./stock-import-modal";
import { MedicineFormModal } from "./medicine-form-modal";

const selectStyle = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%230c1638' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
  backgroundRepeat: "no-repeat",
  backgroundPosition: "right 0.8rem center",
  backgroundSize: "15px",
};

const summaryStyles: Record<
  StockStatus | "total",
  { label: string; icon: typeof Pill; box: string }
> = {
  total: {
    label: "Total listed",
    icon: Pill,
    box: "bg-brand-50 text-brand-700",
  },
  in_stock: {
    label: "In stock",
    icon: CheckCircle2,
    box: "bg-emerald-50 text-emerald-600",
  },
  out_of_stock: {
    label: "Out of stock",
    icon: AlertCircle,
    box: "bg-rose-50 text-rose-500",
  },
};

/** "unpriced" lists what a hospital pharmacy still has to fill in. */
type StatusFilter = "all" | "unpriced" | StockStatus;

export function StockManager() {
  const { t, locale } = useLanguage();
  const { pharmacy, saveMedicine, deleteMedicine, importMedicines } = useApp();
  const { toast } = useToast();

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Medicine | null>(null);
  const [importOpen, setImportOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Medicine | null>(null);
  const [deleting, setDeleting] = useState(false);

  const categories = useMemo(() => {
    if (!pharmacy) return [];
    const known = CATEGORIES.filter((category) =>
      pharmacy.medicines.some((medicine) => medicine.category === category),
    );
    const names = CATEGORIES as readonly string[];
    const unknown = Array.from(
      new Set(
        pharmacy.medicines
          .map((medicine) => medicine.category)
          .filter((category) => category && !names.includes(category)),
      ),
    );
    return [...known, ...unknown];
  }, [pharmacy]);

  const filtered = useMemo(() => {
    if (!pharmacy) return [];
    const needle = query.trim().toLowerCase();
    return pharmacy.medicines.filter((medicine) => {
      const matchesCategory =
        categoryFilter === "All" || medicine.category === categoryFilter;
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "unpriced"
          ? !isPriceListed(medicine)
          : medicine.status === statusFilter);
      const haystack = [
        medicine.name,
        medicine.genericName,
        medicine.manufacturer,
        medicine.category,
        medicine.packSize,
      ]
        .join(" ")
        .toLowerCase();
      const matchesQuery = !needle || haystack.includes(needle);
      return matchesCategory && matchesStatus && matchesQuery;
    });
  }, [categoryFilter, pharmacy, query, statusFilter]);

  if (!pharmacy) return null;

  const counts = getCounts(pharmacy.medicines);
  const hasFilters =
    query.trim() !== "" || categoryFilter !== "All" || statusFilter !== "all";

  const clearFilters = () => {
    setQuery("");
    setCategoryFilter("All");
    setStatusFilter("all");
  };

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (medicine: Medicine) => {
    setEditing(medicine);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  const handleSubmit = async (input: MedicineInput, id?: string) => {
    await saveMedicine(input, id);
    toast({
      title: id ? "Medicine updated" : "Medicine added",
      description: t("{name} is now shown on your public stock list.", { name: input.name.trim() }),
      variant: "success",
    });
    closeForm();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteMedicine(deleteTarget.id);
      toast({
        title: "Medicine removed",
        description: t("{name} was removed from your stock list.", { name: deleteTarget.name }),
        variant: "success",
      });
      setDeleteTarget(null);
    } catch (deleteError) {
      toast({
        title: "Couldn't remove medicine",
        description:
          deleteError instanceof Error
            ? deleteError.message
            : "Please try again.",
        variant: "error",
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleImport = async (rows: StockRow[]) => {
    await importMedicines(rows);
    toast({
      title: "Weekly stock updated",
      description: t("Medicines saved: {count}. Your website shows today's date.", { count: rows.length }),
      variant: "success",
    });
    setImportOpen(false);
  };

  const summary = [
    { key: "total" as const, value: pharmacy.medicines.length },
    ...STOCK_STATUSES.map((status) => ({
      key: status,
      value: counts[status],
    })),
  ];

  return (
    <div className="animate-fade-up">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-brand-600">
            {t("Weekly stock")}
          </p>
          <h1 className="mt-2 text-[2rem] font-extrabold leading-none tracking-[-0.04em] text-brand-950 sm:text-[2.35rem]">
            {t("Medicine stock")}
          </h1>
          <p className="mt-2.5 max-w-xl text-[13.5px] leading-6 text-brand-950/55">
            {t("Add, update or remove medicines. Every change refreshes the “last updated” date on your public page.")}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-brand-950/10 bg-white px-4.5 text-[13px] font-extrabold text-brand-900 shadow-sm transition hover:border-brand-700/20 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            <Upload className="size-4 text-brand-600" />
            {t("Update from Excel")}
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-brand-800 px-5 text-[13px] font-extrabold text-white shadow-[0_16px_30px_-16px_rgba(16,28,70,0.75)] transition hover:bg-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            <Plus className="size-4" strokeWidth={2.6} />
            {t("Add medicine")}
          </button>
        </div>
      </div>

      <section className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-3 max-xl:[&>:first-child]:col-span-2">
        {summary.map((item) => {
          const meta = summaryStyles[item.key];
          const Icon = meta.icon;
          return (
            <div
              key={item.key}
              className="flex items-center gap-3 rounded-3xl border border-brand-950/8 bg-white p-3.5 shadow-soft sm:p-4"
            >
              <span
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-xl",
                  meta.box,
                )}
              >
                <Icon className="size-[18px]" />
              </span>
              <div className="min-w-0">
                <p className="text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-brand-950/40">
                  {t(meta.label)}
                </p>
                <p className="mt-0.5 text-[1.45rem] font-extrabold leading-none tracking-[-0.03em] text-brand-950 tabular-nums">
                  {item.value}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      <section className="mt-5 overflow-hidden rounded-3xl border border-brand-950/8 bg-white shadow-soft">
        <div className="flex flex-col gap-3 border-b border-brand-950/8 px-4 py-4 sm:px-6 xl:flex-row xl:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-[17px] -translate-y-1/2 text-brand-950/35"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("Search medicine, salt or manufacturer…")}
              aria-label={t("Search medicine stock")}
              className="h-11 w-full rounded-xl border border-brand-950/10 bg-paper-50/60 pl-10 pr-10 text-[13px] font-semibold text-brand-950 placeholder:font-medium placeholder:text-brand-950/35 transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-500/10"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={t("Clear search")}
                className="absolute right-2.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-brand-950/40 transition hover:bg-brand-50 hover:text-brand-950 focus-visible:outline-2 focus-visible:outline-brand-500"
              >
                <X className="size-4" />
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label={t("Filter by category")}
              style={selectStyle}
              className="h-11 w-full appearance-none rounded-xl border border-brand-950/10 bg-paper-50/60 pl-3.5 pr-9 text-[12.5px] font-bold text-brand-900 transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-500/10 sm:w-[168px]"
            >
              <option value="All">{t("All categories")}</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {t(category)}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as StatusFilter)
              }
              aria-label={t("Filter by stock status")}
              style={selectStyle}
              className="h-11 w-full appearance-none rounded-xl border border-brand-950/10 bg-paper-50/60 pl-3.5 pr-9 text-[12.5px] font-bold text-brand-900 transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-500/10 sm:w-[142px]"
            >
              <option value="all">{t("All statuses")}</option>
              {STOCK_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {t(STATUS_META[status].label)}
                </option>
              ))}
              {pharmacy.inHospital ? (
                <option value="unpriced">{t("Price details missing")}</option>
              ) : null}
            </select>
          </div>

          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold text-brand-700 transition hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-500"
            >
              <X className="size-3.5" />
              {t("Clear")}
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-4 pb-1 pt-4 text-[11.5px] font-bold text-brand-950/45 sm:px-6">
          <p>
            <T
              values={{
                shown: <span className="text-brand-950/75">{filtered.length}</span>,
                total: <span className="text-brand-950/75">{pharmacy.medicines.length}</span>,
              }}
            >
              {"Showing {shown} of {total} medicines"}
            </T>
          </p>
          <p className="inline-flex items-center gap-1.5">
            <CalendarClock className="size-3.5" />
            {t("Last updated")} {formatDate(pharmacy.stockUpdatedAt, locale)}
          </p>
        </div>

        {filtered.length > 0 ? (
          <>
            <div className="hidden px-6 pb-2 pt-3 text-[10px] font-extrabold uppercase tracking-[0.13em] text-brand-950/35 xl:grid xl:grid-cols-[minmax(0,1fr)_160px_104px_168px_84px] xl:gap-4">
              <span>{t("Medicine")}</span>
              <span>{t("Category")}</span>
              <span>{t("Pack size")}</span>
              <span>{t("Status")}</span>
              <span className="text-right">{t("Actions")}</span>
            </div>

            <ul className="divide-y divide-brand-950/6">
              {filtered.map((medicine) => {
                const meta = STATUS_META[medicine.status];
                const statusLabel = [t(meta.label), formatQuantity(medicine.quantity, t)]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <li
                    key={medicine.id}
                    className="px-4 py-4 transition hover:bg-paper-50/40 sm:px-6 xl:grid xl:grid-cols-[minmax(0,1fr)_160px_104px_168px_84px] xl:items-center xl:gap-4"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={cn(
                          "mt-0.5 grid size-10 shrink-0 place-items-center rounded-2xl",
                          medicine.status === "in_stock" && "bg-emerald-50 text-emerald-600",
                          medicine.status === "out_of_stock" && "bg-rose-50 text-rose-500",
                        )}
                      >
                        <Pill className="size-[18px]" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <p className="break-words text-sm font-extrabold leading-5 tracking-[-0.01em] text-brand-950">
                            {medicine.name}
                          </p>
                          {medicine.prescriptionRequired ? (
                            <span
                              title={t("Prescription required")}
                              className="inline-flex items-center rounded-md bg-brand-50 px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wide text-brand-700 ring-1 ring-inset ring-brand-700/10"
                            >
                              Rx
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 break-words text-[12px] leading-5 text-brand-950/50">
                          {medicine.genericName}
                        </p>
                        {pharmacy.inHospital ? (
                          <p
                            className={cn(
                              "mt-1 text-[12px] font-semibold leading-5 tabular-nums",
                              isPriceListed(medicine)
                                ? "text-brand-950/70"
                                : "text-amber-800",
                            )}
                          >
                            {[
                              medicine.purchasePrice == null
                                ? t("Purchase price missing")
                                : t("Purchase {price}", { price: formatPrice(medicine.purchasePrice) }),
                              medicine.salePrice == null
                                ? t("Sale price missing")
                                : t("Sale {price}", { price: formatPrice(medicine.salePrice) }),
                              medicine.manufacturer.trim()
                                ? ""
                                : t("Manufacturer missing"),
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        ) : null}
                        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold text-brand-950/45 xl:hidden">
                          <span className="rounded-md bg-paper-100 px-2 py-0.5 text-brand-950/65">
                            {t(medicine.category)}
                          </span>
                          {medicine.packSize ? (
                            <span>{medicine.packSize}</span>
                          ) : null}
                          {medicine.manufacturer ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{medicine.manufacturer}</span>
                            </>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="hidden xl:block">
                      <span className="inline-flex rounded-lg bg-paper-100 px-2.5 py-1 text-[11px] font-bold leading-4 text-brand-950/65">
                        {t(medicine.category)}
                      </span>
                    </div>

                    <div className="hidden text-[12px] font-semibold leading-5 text-brand-950/60 xl:block">
                      {medicine.packSize || "—"}
                    </div>

                    <div className="hidden xl:block">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] font-extrabold",
                          meta.badge,
                        )}
                      >
                        <span className={cn("size-1.5 rounded-full", meta.dot)} />
                        {statusLabel}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3 pl-[52px] xl:hidden">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] font-extrabold",
                          meta.badge,
                        )}
                      >
                        <span className={cn("size-1.5 rounded-full", meta.dot)} />
                        {statusLabel}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(medicine)}
                          aria-label={t("Edit {name}", { name: medicine.name })}
                          className="grid size-9 place-items-center rounded-xl border border-brand-950/8 bg-white text-brand-950/55 shadow-sm transition hover:border-brand-700/20 hover:text-brand-800 focus-visible:outline-2 focus-visible:outline-brand-500"
                        >
                          <Pencil className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(medicine)}
                          aria-label={t("Delete {name}", { name: medicine.name })}
                          className="grid size-9 place-items-center rounded-xl border border-brand-950/8 bg-white text-brand-950/45 shadow-sm transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-rose-400"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </div>

                    <div className="hidden items-center justify-end gap-1 xl:flex">
                      <button
                        type="button"
                        onClick={() => openEdit(medicine)}
                        aria-label={t("Edit {name}", { name: medicine.name })}
                        title={t("Edit")}
                        className="grid size-9 place-items-center rounded-xl text-brand-950/45 transition hover:bg-brand-50 hover:text-brand-800 focus-visible:outline-2 focus-visible:outline-brand-500"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(medicine)}
                        aria-label={t("Delete {name}", { name: medicine.name })}
                        title={t("Delete")}
                        className="grid size-9 place-items-center rounded-xl text-brand-950/40 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-rose-400"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <div className="px-4 pb-4 pt-3 sm:px-6">
            <div className="mx-auto grid max-w-sm place-items-center rounded-2xl border border-dashed border-brand-950/12 bg-paper-50/50 px-5 py-11 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-white text-brand-950/35 shadow-sm ring-1 ring-inset ring-brand-950/8">
                {pharmacy.medicines.length === 0 ? (
                  <Pill className="size-5" />
                ) : (
                  <SearchX className="size-5" />
                )}
              </span>
              <h2 className="mt-4 text-base font-extrabold text-brand-950">
                {pharmacy.medicines.length === 0
                  ? t("No medicines yet")
                  : t("No medicines match these filters")}
              </h2>
              <p className="mt-1 text-[12.5px] leading-5 text-brand-950/50">
                {pharmacy.medicines.length === 0
                  ? t("Add your first medicine, or upload an Excel file to build the whole list at once.")
                  : t("Try a different search, status or category.")}
              </p>
              {pharmacy.medicines.length === 0 ? (
                <button
                  type="button"
                  onClick={openAdd}
                  className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-brand-800 px-4 text-xs font-extrabold text-white transition hover:bg-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
                >
                  <Plus className="size-4" />
                  {t("Add medicine")}
                </button>
              ) : hasFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-brand-800 px-4 text-xs font-extrabold text-white transition hover:bg-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
                >
                  <X className="size-4" />
                  {t("Clear filters")}
                </button>
              ) : null}
            </div>
          </div>
        )}

        <div className="border-t border-brand-950/8 bg-paper-50/60 px-4 py-4 sm:px-6">
          <p className="text-[11.5px] leading-5 text-brand-950/45">
            {pharmacy.inHospital
              ? t("Changes are saved immediately. The public page shows stock status, quantity, purchase price and sale price.")
              : t("Changes are saved immediately. The public page shows stock status and quantity. Inside a hospital? Turn on prices in Pharmacy profile, under Drug licence.")}
          </p>
        </div>
      </section>

      <MedicineFormModal
        open={formOpen}
        medicine={editing}
        showPrices={pharmacy.inHospital}
        onClose={closeForm}
        onSubmit={handleSubmit}
      />

      <StockImportModal
        open={importOpen}
        pharmacy={pharmacy}
        onClose={() => setImportOpen(false)}
        onImport={handleImport}
      />

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        title={t("Remove this medicine?")}
        description={t("It will disappear from your public stock list straight away. This cannot be undone.")}
        size="sm"
        closeOnBackdrop={!deleting}
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
              className="inline-flex h-11 items-center justify-center rounded-2xl border border-brand-950/10 bg-white px-5 text-sm font-extrabold text-brand-900 transition hover:bg-paper-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-brand-500"
            >
              {t("Keep medicine")}
            </button>
            <button
              type="button"
              onClick={() => {
                void handleDelete();
              }}
              disabled={deleting}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-rose-600 px-5 text-sm font-extrabold text-white transition hover:bg-rose-700 disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500"
            >
              {deleting ? (
                <Spinner className="size-4" />
              ) : (
                <Trash2 className="size-4" />
              )}
              {t("Remove medicine")}
            </button>
          </>
        }
      >
        {deleteTarget ? (
          <div className="rounded-2xl border border-brand-950/8 bg-paper-50/70 p-4">
            <p className="text-sm font-extrabold text-brand-950">
              {deleteTarget.name}
            </p>
            <p className="mt-1 text-[12.5px] leading-5 text-brand-950/55">
              {deleteTarget.genericName}
            </p>
            <p className="mt-2 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-brand-950/45">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  STATUS_META[deleteTarget.status].dot,
                )}
              />
              {t(STATUS_META[deleteTarget.status].label)} ·{" "}
              {deleteTarget.packSize || t("Pack size not set")}
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
