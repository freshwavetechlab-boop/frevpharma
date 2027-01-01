"use client";

import { useDeferredValue, useMemo, useState } from "react";
import {
  CalendarClock,
  Pill,
  Search,
  SearchX,
  X,
} from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { CATEGORIES, STATUS_META, STOCK_STATUSES } from "@/lib/constants";
import {
  fillTemplate,
  type Dictionary,
  type Language,
} from "@/lib/i18n";
import type { Medicine, Pharmacy } from "@/lib/types";
import { cn, formatDate, formatPrice, formatQuantity } from "@/lib/utils";

const statusIconStyles: Record<Medicine["status"], string> = {
  in_stock: "bg-emerald-50 text-emerald-600",
  out_of_stock: "bg-rose-50 text-rose-500",
};

export function MedicineBrowser({
  pharmacy,
  language,
  t,
}: {
  pharmacy: Pharmacy;
  language: Language;
  t: Dictionary;
}) {
  const [query, setQuery] = useState("");
  const { t: translate } = useLanguage();
  const [category, setCategory] = useState("All");
  const [availableOnly, setAvailableOnly] = useState(false);
  const deferredQuery = useDeferredValue(query);

  const dateLocale = language === "hi" ? "hi-IN-u-nu-latn" : "en-IN";

  const categories = useMemo(() => {
    const known = CATEGORIES.filter((item) =>
      pharmacy.medicines.some((medicine) => medicine.category === item),
    );
    const names = CATEGORIES as readonly string[];
    const unknown = Array.from(
      new Set(
        pharmacy.medicines
          .map((medicine) => medicine.category)
          .filter((item) => item && !names.includes(item)),
      ),
    );
    return [...known, ...unknown];
  }, [pharmacy.medicines]);

  const filtered = useMemo(() => {
    const needle = deferredQuery.trim().toLowerCase();

    return pharmacy.medicines.filter((medicine) => {
      const matchesCategory =
        category === "All" || medicine.category === category;
      const matchesAvailability =
        !availableOnly || medicine.status !== "out_of_stock";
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

      return matchesCategory && matchesAvailability && matchesQuery;
    });
  }, [availableOnly, category, deferredQuery, pharmacy.medicines]);

  const hasActiveFilters =
    query.trim() !== "" || category !== "All" || availableOnly;

  const clearFilters = () => {
    setQuery("");
    setCategory("All");
    setAvailableOnly(false);
  };

  const categoryLabel = (name: string) => t.categories[name] ?? name;

  return (
    <section id="stock" className="container-page scroll-mt-24 pb-16 lg:pb-20">
      <div className="overflow-hidden rounded-3xl border border-brand-950/8 bg-white shadow-soft">
        <div className="border-b border-brand-950/8 px-5 pb-6 pt-7 sm:px-8 lg:px-10 lg:pt-9">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand-600">
                {t.stockEyebrow}
              </p>
              <h2 className="mt-2 text-balance text-[1.8rem] font-extrabold leading-[1.12] tracking-[-0.035em] text-brand-950 sm:text-4xl">
                {t.stockTitle}
              </h2>
              <p className="mt-3 text-[14px] leading-6 text-brand-950/60">
                {t.stockSubtitle}
              </p>
            </div>

            <div className="inline-flex shrink-0 items-center gap-3 self-start rounded-2xl bg-brand-50 px-4 py-3 ring-1 ring-inset ring-brand-700/10 lg:self-auto">
              <span className="grid size-9 place-items-center rounded-xl bg-white text-brand-700 shadow-sm">
                <CalendarClock className="size-[18px]" />
              </span>
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-brand-700/65">
                  {t.stockCardTitle}
                </p>
                <p className="mt-0.5 text-[13px] font-extrabold text-brand-900">
                  {formatDate(pharmacy.stockUpdatedAt, dateLocale)}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-brand-950/35"
              />
              <input
                type="search"
                inputMode="search"
                autoComplete="off"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchPlaceholder}
                className="h-12 w-full rounded-2xl border border-brand-950/10 bg-paper-50/60 pl-11 pr-11 text-sm font-semibold text-brand-950 placeholder:font-medium placeholder:text-brand-950/35 transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-500/10"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label={translate("Clear search")}
                  className="absolute right-3 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-brand-950/40 transition hover:bg-brand-50 hover:text-brand-950 focus-visible:outline-2 focus-visible:outline-brand-500"
                >
                  <X className="size-4" />
                </button>
              ) : null}
            </div>

            <label className="inline-flex h-12 shrink-0 cursor-pointer select-none items-center gap-2.5 self-start rounded-2xl border border-brand-950/10 bg-paper-50/60 px-4 text-[13px] font-bold text-brand-900 transition hover:border-brand-700/20 lg:self-auto">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(event) => setAvailableOnly(event.target.checked)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "relative h-5 w-9 rounded-full transition-colors",
                  availableOnly ? "bg-brand-600" : "bg-brand-950/15",
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-all",
                    availableOnly ? "left-[18px]" : "left-0.5",
                  )}
                />
              </span>
              {t.availableOnly}
            </label>
          </div>

          <div
            className="no-scrollbar -mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1"
            role="group"
            aria-label={translate("Filter by category")}
          >
            <button
              type="button"
              onClick={() => setCategory("All")}
              aria-pressed={category === "All"}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500",
                category === "All"
                  ? "bg-brand-800 text-white shadow-sm"
                  : "bg-paper-100 text-brand-950/65 hover:bg-brand-50 hover:text-brand-900",
              )}
            >
              {t.allCategories}
              <span
                className={cn(
                  "ml-1.5 tabular-nums",
                  category === "All" ? "text-white/60" : "text-brand-950/35",
                )}
              >
                {pharmacy.medicines.length}
              </span>
            </button>
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                aria-pressed={category === item}
                className={cn(
                  "shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500",
                  category === item
                    ? "bg-brand-800 text-white shadow-sm"
                    : "bg-paper-100 text-brand-950/65 hover:bg-brand-50 hover:text-brand-900",
                )}
              >
                {categoryLabel(item)}
              </button>
            ))}
          </div>
        </div>

        <div className="px-5 py-5 sm:px-8 lg:px-10">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
            <p className="text-xs font-bold text-brand-950/45">
              {fillTemplate(t.showingCount, {
                shown: filtered.length,
                total: pharmacy.medicines.length,
              })}
            </p>
            <div className="hidden items-center gap-4 sm:flex">
              {STOCK_STATUSES.map((status) => (
                <span
                  key={status}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-950/45"
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      STATUS_META[status].dot,
                    )}
                  />
                  {t.status[status]}
                </span>
              ))}
            </div>
          </div>

          {filtered.length > 0 ? (
            <ul className="divide-y divide-brand-950/6">
              {filtered.map((medicine) => {
                const statusMeta = STATUS_META[medicine.status];
                return (
                  <li
                    key={medicine.id}
                    className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
                  >
                    <div className="flex min-w-0 items-start gap-3.5">
                      <span
                        className={cn(
                          "mt-0.5 grid size-10 shrink-0 place-items-center rounded-2xl",
                          statusIconStyles[medicine.status],
                        )}
                      >
                        <Pill className="size-[18px]" strokeWidth={2.1} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <h3 className="text-[15px] font-extrabold tracking-[-0.01em] text-brand-950">
                            {medicine.name}
                          </h3>
                          {medicine.prescriptionRequired ? (
                            <span
                              title={t.rxRequired}
                              aria-label={t.rxRequired}
                              className="inline-flex items-center rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-brand-700 ring-1 ring-inset ring-brand-700/10"
                            >
                              Rx
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-[12.5px] leading-5 text-brand-950/60">
                          {medicine.genericName}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] font-semibold text-brand-950/50">
                          <span className="rounded-md bg-paper-100 px-2 py-0.5 text-brand-950/60">
                            {categoryLabel(medicine.category)}
                          </span>
                          {medicine.packSize ? (
                            <span>{medicine.packSize}</span>
                          ) : null}
                          {medicine.manufacturer ? (
                            <span className="inline-flex items-baseline gap-2.5">
                              <span aria-hidden="true">·</span>
                              <span>{medicine.manufacturer}</span>
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-3 pl-[54px] sm:pl-0">
                      {(pharmacy.showPurchasePrice || pharmacy.showSalePrice) ? (
                        <dl className="flex gap-6 sm:text-right">
                          {[
                            [t.purchasePrice, medicine.purchasePrice, pharmacy.showPurchasePrice] as const,
                            [t.salePrice, medicine.salePrice, pharmacy.showSalePrice] as const,
                          ].filter(([, , visible]) => visible).map(([label, price]) => (
                            <div key={label} className="sm:w-24">
                              <dt className="text-[11.5px] font-semibold text-brand-950/60">
                                {label}
                              </dt>
                              <dd className="mt-0.5 text-[14px] font-extrabold tabular-nums text-brand-950">
                                {price == null ? t.priceMissing : formatPrice(price)}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      ) : null}
                      <span
                        className={cn(
                          "inline-flex items-center justify-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-extrabold",
                          (pharmacy.showPurchasePrice || pharmacy.showSalePrice) && "sm:min-w-40",
                          statusMeta.badge,
                        )}
                      >
                        <span
                          className={cn(
                            "size-1.5 rounded-full",
                            statusMeta.dot,
                          )}
                        />
                        {[
                          t.status[medicine.status],
                          formatQuantity(medicine.quantity, translate),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="grid place-items-center rounded-2xl border border-dashed border-brand-950/12 bg-paper-50/50 px-5 py-12 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-white text-brand-950/35 shadow-sm ring-1 ring-inset ring-brand-950/8">
                <SearchX className="size-5" />
              </span>
              <h3 className="mt-4 text-base font-extrabold text-brand-950">
                {pharmacy.medicines.length ? t.noResultsTitle : t.noStockTitle}
              </h3>
              <p className="mt-1 max-w-sm text-[13px] leading-5 text-brand-950/55">
                {pharmacy.medicines.length ? t.noResultsBody : t.noStockBody}
              </p>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-brand-800 px-4 text-xs font-extrabold text-white transition hover:bg-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
                >
                  {t.clearFilters}
                </button>
              ) : null}
            </div>
          )}
        </div>

        <div className="border-t border-brand-950/8 bg-paper-50/60 px-5 py-4 sm:px-8 lg:px-10">
          <p className="text-xs leading-5 text-brand-950/50">
            {(pharmacy.showPurchasePrice || pharmacy.showSalePrice) ? `${t.priceNote} ` : null}
            {t.stockFootnote}
          </p>
        </div>
      </div>
    </section>
  );
}
