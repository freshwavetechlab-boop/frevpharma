"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Globe,
  IndianRupee,
  ListChecks,
  MapPin,
  Pill,
  ShieldCheck,
  UserRoundCheck,
} from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useApp } from "@/components/providers/app-provider";
import { useToast } from "@/components/providers/toast-provider";
import { ActivateCard } from "./activate-card";
import { STATUS_META, STOCK_STATUSES } from "@/lib/constants";
import type { StockStatus } from "@/lib/types";
import {
  cn,
  formatDate,
  formatLongDate,
  formatRelativeUpdate,
  getCounts,
  getPageChecks,
  getPharmacyUrl,
  getStockUpdateInfo,
} from "@/lib/utils";

const statStyles: Record<
  StockStatus | "total",
  { icon: typeof Pill; box: string; hint: string }
> = {
  total: {
    icon: Pill,
    box: "bg-brand-50 text-brand-700",
    hint: "Listed on the public page",
  },
  in_stock: {
    icon: CheckCircle2,
    box: "bg-emerald-50 text-emerald-600",
    hint: "Available at the counter",
  },
  out_of_stock: {
    icon: AlertCircle,
    box: "bg-rose-50 text-rose-500",
    hint: "Not available right now",
  },
};

function StatCard({
  label,
  value,
  kind,
}: {
  label: string;
  value: number;
  kind: keyof typeof statStyles;
}) {
  const { t } = useLanguage();
  const meta = statStyles[kind];
  const Icon = meta.icon;

  return (
    <div className="rounded-3xl border border-brand-950/8 bg-white p-4 shadow-soft sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11.5px] font-extrabold uppercase tracking-[0.1em] text-brand-950/45">
          {label}
        </span>
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-xl",
            meta.box,
          )}
        >
          <Icon className="size-[18px]" />
        </span>
      </div>
      <p className="mt-3 text-[2rem] font-extrabold leading-none tracking-[-0.04em] text-brand-950 tabular-nums sm:text-[2.2rem]">
        {value}
      </p>
      <p className="mt-2 text-[11.5px] font-semibold leading-5 text-brand-950/45">
        {t(meta.hint)}
      </p>
    </div>
  );
}

function CardHeader({
  icon,
  title,
  subtitle,
  action,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700">
          {icon}
        </span>
        <div>
          <h2 className="text-[16px] font-extrabold tracking-[-0.02em] text-brand-950">
            {title}
          </h2>
          <p className="mt-0.5 text-[12px] leading-5 text-brand-950/50">
            {subtitle}
          </p>
        </div>
      </div>
      {action}
    </div>
  );
}

export function OverviewScreen() {
  const { t, locale } = useLanguage();
  const { pharmacy } = useApp();
  const { toast } = useToast();
  const [publicUrl, setPublicUrl] = useState("");

  const slug = pharmacy?.slug ?? "";

  useEffect(() => {
    const timer = window.setTimeout(() => setPublicUrl(getPharmacyUrl(slug)), 0);
    return () => window.clearTimeout(timer);
  }, [slug]);

  const attention = useMemo(() => {
    if (!pharmacy) return [];
    return pharmacy.medicines.filter(
      (medicine) => medicine.status === "out_of_stock",
    );
  }, [pharmacy]);

  if (!pharmacy) return null;

  const base = `/${pharmacy.slug}/admin`;

  const activated = pharmacy.activation === "approved";
  const counts = getCounts(pharmacy.medicines);
  const updateInfo = getStockUpdateInfo(pharmacy.stockUpdatedAt);
  const checks = getPageChecks(pharmacy);
  const weekProgress = updateInfo.progress;
  const today = new Date();

  const copyLink = async () => {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      toast({
        title: "Public link copied",
        description: publicUrl,
        variant: "success",
      });
    } catch {
      toast({
        title: "Couldn't copy the link",
        description: "Copy the address from the address bar of the public page.",
        variant: "error",
      });
    }
  };

  const checklist = [
    {
      label: "Drug licence details",
      helper: !checks.licence
        ? "Add licence number and holder"
        : checks.licenceExpired
          ? "The validity date on your page has passed"
          : pharmacy.licenceNumber,
      done: checks.licence && !checks.licenceExpired,
      href: `${base}/profile`,
      icon: ShieldCheck,
    },
    {
      label: "Shop address",
      helper: checks.address
        ? `${pharmacy.city}, ${pharmacy.pincode}`
        : "Add street, city, state and PIN code",
      done: checks.address,
      href: `${base}/profile`,
      icon: MapPin,
    },
    {
      label: "Registered pharmacist",
      helper: checks.pharmacist
        ? `${pharmacy.pharmacistName} · ${pharmacy.pharmacistRegistrationNumber}`
        : "Add name, registration no. and photo",
      done: checks.pharmacist,
      href: `${base}/profile`,
      icon: UserRoundCheck,
    },
    {
      label: "Weekly medicine stock",
      helper: checks.stock
        ? t("{count} medicines, updated this week", { count: pharmacy.medicines.length })
        : pharmacy.medicines.length
          ? "Not updated for 7 days or more"
          : "Add your first medicine",
      done: checks.stock,
      href: `${base}/stock`,
      icon: Pill,
    },
    ...((pharmacy.showPurchasePrice || pharmacy.showSalePrice)
      ? [
          {
            label: "Public prices",
            helper: checks.unpriced
              ? t("Price or manufacturer missing for: {count}", { count: checks.unpriced })
              : "Shown for every medicine",
            done: pharmacy.medicines.length > 0 && checks.unpriced === 0,
            href: `${base}/stock`,
            icon: IndianRupee,
          },
        ]
      : []),
    {
      label: "Public page status",
      helper: checks.published
        ? "Anyone can open it without a login"
        : pharmacy.paused
          ? "Paused by FrevoPharma. Please contact us"
          : activated
            ? "Hidden — publish from profile"
            : "Activate your website first",
      done: checks.published,
      href: activated ? `${base}/profile` : base,
      icon: Globe,
    },
  ];

  const completeCount = checklist.filter((item) => item.done).length;

  const live = pharmacy.isPublished && !pharmacy.paused;

  return (
    <div className="animate-fade-up">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-brand-950/40">
            <CalendarClock className="size-3.5" />
            {formatLongDate(today, locale)}
          </p>
          <h1 className="mt-2 text-[2rem] font-extrabold leading-none tracking-[-0.04em] text-brand-950 sm:text-[2.35rem]">
            {t("Overview")}
          </h1>
          <p className="mt-2.5 text-[13.5px] leading-6 text-brand-950/55">
            {t("Everything a visitor sees on your public pharmacy page, at a glance.")}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Link
            href={`/${pharmacy.slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-11 whitespace-nowrap items-center justify-center gap-2 rounded-2xl border border-brand-950/10 bg-white px-4.5 text-[13px] font-extrabold text-brand-900 shadow-sm transition hover:border-brand-700/20 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            <ExternalLink className="size-4 text-brand-600" />
            {t("View public page")}
          </Link>
          <Link
            href={`${base}/stock`}
            className="inline-flex h-11 whitespace-nowrap items-center justify-center gap-2 rounded-2xl bg-brand-800 px-5 text-[13px] font-extrabold text-white shadow-[0_16px_30px_-16px_rgba(16,28,70,0.75)] transition hover:bg-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            <Pill className="size-4" />
            {t("Update stock")}
            <ArrowRight className="size-4 opacity-70" />
          </Link>
        </div>
      </div>

      {activated ? null : <ActivateCard pharmacy={pharmacy} />}

      <section className="relative mt-7 overflow-hidden rounded-3xl bg-brand-900 p-6 text-white shadow-soft sm:p-7 lg:p-8">
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-28 size-72 rounded-full bg-brand-600/40 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-32 left-1/3 size-72 rounded-full bg-amber-400/10 blur-3xl"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          className="absolute -bottom-9 right-8 size-40 text-white/[0.05]"
          fill="none"
        >
          <path
            d="M48 12h24v36h36v24H72v36H48V72H12V48h36V12Z"
            fill="currentColor"
          />
        </svg>

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.08] px-3 py-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-white/80 ring-1 ring-inset ring-white/10">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  live
                    ? "bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.18)]"
                    : "bg-amber-400",
                )}
              />
              {live
                ? t("Public page is live")
                : t("Public page is hidden")}
            </span>
            <h2 className="mt-4 text-balance text-[1.7rem] font-extrabold leading-[1.15] tracking-[-0.03em] sm:text-[2rem]">
              {pharmacy.name}
            </h2>
            <p className="mt-2 max-w-lg text-[13px] leading-6 text-white/55">
              {live
                ? t("Customers can open your page from the counter QR code or a shared link — no app or login needed.")
                : pharmacy.paused
                  ? t("Visitors can't see your page while it is paused.")
                  : activated
                    ? t("Your page is not visible to customers yet. Turn on publishing in Pharmacy profile when you're ready.")
                    : t("Visitors can't see your page until you activate it.")}
            </p>
          </div>

          <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row lg:flex-col xl:flex-row">
            <Link
              href={`/${pharmacy.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-white px-4.5 text-[13px] font-extrabold text-brand-950 shadow-sm transition hover:bg-paper-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {t("Open public page")}
              <ArrowUpRight className="size-4" />
            </Link>
            <button
              type="button"
              onClick={() => {
                void copyLink();
              }}
              disabled={!publicUrl}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.08] px-4.5 text-[13px] font-extrabold text-white transition hover:bg-white/[0.14] disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Copy className="size-4" />
              {t("Copy link")}
            </button>
          </div>
        </div>

        <div className="relative mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-[11.5px] font-semibold text-white/45">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <Globe className="size-3.5 shrink-0" />
            <span className="truncate">
              {publicUrl ? publicUrl.replace(/^https?:\/\//, "") : t("Loading public address…")}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-3.5" />
            {t("Stock updated")} {formatRelativeUpdate(pharmacy.stockUpdatedAt, t)}
          </span>
        </div>
      </section>

      <section className="mt-5 grid grid-cols-2 gap-3.5 xl:grid-cols-3 max-xl:[&>:first-child]:col-span-2">
        <StatCard label={t("Total medicines")} value={pharmacy.medicines.length} kind="total" />
        {STOCK_STATUSES.map((status) => (
          <StatCard
            key={status}
            label={t(STATUS_META[status].label)}
            value={counts[status]}
            kind={status}
          />
        ))}
      </section>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.06fr_0.94fr]">
        <section className="flex h-full flex-col rounded-3xl border border-brand-950/8 bg-white p-5 shadow-soft sm:p-6">
          <CardHeader
            icon={<CalendarClock className="size-5 text-amber-600" />}
            title={t("Weekly stock update")}
            subtitle={t("Keep the list fresh so customers can rely on it.")}
            action={
              <span
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.08em]",
                  updateInfo.isDue
                    ? "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/15"
                    : "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15",
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    updateInfo.isDue ? "bg-amber-500" : "bg-emerald-500",
                  )}
                />
                {updateInfo.isDue ? t("Update due") : t("Current")}
              </span>
            }
          />

          <div className="mt-5 rounded-2xl bg-paper-50 p-4 ring-1 ring-inset ring-brand-950/6 sm:p-5">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
              <div>
                <p className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-brand-950/40">
                  {t("Last updated")}
                </p>
                <p className="mt-1 text-[1.35rem] font-extrabold leading-tight tracking-[-0.03em] text-brand-950">
                  {formatDate(pharmacy.stockUpdatedAt, locale)}
                </p>
                <p className="mt-0.5 text-[11.5px] font-semibold text-brand-950/45">
                  {formatRelativeUpdate(pharmacy.stockUpdatedAt, t)}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-brand-950/40">
                  {t("Next update due")}
                </p>
                <p className="mt-1 text-[13.5px] font-extrabold text-brand-950/80">
                  {formatDate(updateInfo.nextDue, locale)}
                </p>
              </div>
            </div>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-brand-950/8">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  updateInfo.isDue ? "bg-amber-500" : "bg-brand-500",
                )}
                style={{ width: `${weekProgress}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-[10.5px] font-bold text-brand-950/35">
              <span>{t("Day 1")}</span>
              <span>{t("Day 7")}</span>
            </div>
          </div>

          <p className="mt-4 text-[12.5px] leading-6 text-brand-950/50">
            {t("Adding, editing or removing a medicine refreshes the “last updated” date on your public page automatically.")}
          </p>

          <div className="mt-auto flex flex-col gap-2.5 pt-5 sm:flex-row">
            <Link
              href={`${base}/stock`}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-brand-800 px-5 text-[13px] font-extrabold text-white shadow-[0_16px_30px_-16px_rgba(16,28,70,0.75)] transition hover:bg-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            >
              {t("Update medicine stock")}
              <ArrowRight className="size-4 opacity-70" />
            </Link>
            <Link
              href={`${base}/qr`}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-brand-950/10 bg-white px-4.5 text-[13px] font-extrabold text-brand-900 transition hover:bg-paper-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            >
              {t("Print QR poster")}
            </Link>
          </div>
        </section>

        <section className="flex h-full flex-col rounded-3xl border border-brand-950/8 bg-white p-5 shadow-soft sm:p-6">
          <CardHeader
            icon={<AlertTriangle className="size-5 text-amber-600" />}
            title={t("Needs attention")}
            subtitle={t("Medicines that are out of stock.")}
            action={
              attention.length > 0 ? (
                <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-[10.5px] font-extrabold text-amber-800 tabular-nums ring-1 ring-inset ring-amber-600/15">
                  {attention.length}
                </span>
              ) : undefined
            }
          />

          {attention.length > 0 ? (
            <>
              <ul className="mt-4 divide-y divide-brand-950/6">
                {attention.slice(0, 5).map((medicine) => {
                  const meta = STATUS_META[medicine.status];
                  return (
                    <li
                      key={medicine.id}
                      className="flex items-center gap-3 py-3 first:pt-1 last:pb-1"
                    >
                      <span
                        className="grid size-9 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-500"
                      >
                        <Pill className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-extrabold text-brand-950">
                          {medicine.name}
                        </p>
                        <p className="mt-0.5 truncate text-[11.5px] text-brand-950/45">
                          {medicine.packSize || medicine.genericName}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-1 text-[10.5px] font-extrabold",
                          meta.badge,
                        )}
                      >
                        <span
                          className={cn("size-1.5 rounded-full", meta.dot)}
                        />
                        {t(meta.label)}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-auto pt-4">
                <Link
                  href={`${base}/stock`}
                  className="flex h-11 items-center justify-center gap-2 rounded-2xl border border-brand-950/10 bg-paper-50 text-[13px] font-extrabold text-brand-900 transition hover:border-brand-700/20 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
                >
                  {attention.length > 5
                    ? t("View all {count} items in stock", { count: attention.length })
                    : t("Manage medicine stock")}
                  <ArrowRight className="size-4 opacity-60" />
                </Link>
              </div>
            </>
          ) : (
            <div className="mt-5 grid flex-1 place-items-center rounded-2xl border border-dashed border-brand-950/12 bg-paper-50/60 px-5 py-10 text-center">
              <div>
                <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="size-5" />
                </span>
                <p className="mt-3 text-sm font-extrabold text-brand-950">
                  {t("Everything is in stock")}
                </p>
                <p className="mt-1 text-xs leading-5 text-brand-950/50">
                  {t("Out-of-stock medicines will appear here.")}
                </p>
              </div>
            </div>
          )}
        </section>
      </div>

      <section className="mt-5 rounded-3xl border border-brand-950/8 bg-white p-5 shadow-soft sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <CardHeader
            icon={<ListChecks className="size-5 text-brand-700" />}
            title={t("Inspection checklist")}
            subtitle={t("Details a drug inspector can check on your page. Keep the QR poster at your counter too.")}
          />
          <span className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-brand-50 px-3 py-1.5 text-[11px] font-extrabold text-brand-700 ring-1 ring-inset ring-brand-600/10">
            <CheckCircle2 className="size-3.5" />
            {t("{done} of {total} ready", { done: completeCount, total: checklist.length })}
          </span>
        </div>

        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-brand-950/6">
          <div
            className="h-full rounded-full bg-brand-500 transition-all"
            style={{ width: `${(completeCount / checklist.length) * 100}%` }}
          />
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {checklist.map((item) => {
            const Icon = item.icon;
            const content = (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "grid size-9 place-items-center rounded-xl",
                      item.done
                        ? "bg-brand-50 text-brand-700"
                        : "bg-amber-50 text-amber-600",
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  {item.done ? (
                    <CheckCircle2 className="size-[18px] text-emerald-500" />
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-amber-700">
                      {t("Fix")}
                      <ArrowRight className="size-3" />
                    </span>
                  )}
                </div>
                <p className="mt-3 text-[13px] font-extrabold text-brand-950">
                  {t(item.label)}
                </p>
                <p className="mt-1 break-words text-[11.5px] leading-5 text-brand-950/45">
                  {t(item.helper)}
                </p>
              </>
            );

            return item.done ? (
              <div
                key={item.label}
                className="rounded-2xl border border-brand-950/8 bg-paper-50/40 p-4"
              >
                {content}
              </div>
            ) : (
              <Link
                key={item.label}
                href={item.href}
                className="rounded-2xl border border-amber-600/15 bg-amber-50/40 p-4 transition hover:border-amber-600/30 hover:bg-amber-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
              >
                {content}
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
