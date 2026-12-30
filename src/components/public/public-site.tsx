"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Check,
  ChevronRight,
  FileText,
  Info,
  List,
  LockKeyhole,
  MapPin,
  Navigation,
  Phone,
  PhoneCall,
  Pill,
  QrCode,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
} from "lucide-react";
import { BrandMark, Logo } from "@/components/ui/brand";
import { Spinner } from "@/components/ui/loader";
import { useQrDataUrl } from "@/components/ui/qr-code";
import { COMPANY, STOCK_STATUSES, STATUS_META, STORAGE_KEYS } from "@/lib/constants";
import {
  fillTemplate,
  getDictionary,
  type Dictionary,
  type Language,
} from "@/lib/i18n";
import type { Pharmacy } from "@/lib/types";
import {
  cn,
  formatDate,
  formatDateOnly,
  getCounts,
  getDirectionsUrl,
  getFullAddress,
  getPharmacyUrl,
  getTelHref,
} from "@/lib/utils";
import { LanguageToggle } from "./language-toggle";
import { LicenceCopies } from "./licence-copies";
import { MedicineBrowser } from "./medicine-browser";
import { usePublicPharmacy } from "./use-public-pharmacy";

function localeFor(language: Language) {
  return language === "hi" ? "hi-IN-u-nu-latn" : "en-IN";
}

function displayPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  if (digits.length === 12 && digits.startsWith("91")) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return phone;
}

export default function PublicSite({ slug }: { slug: string }) {
  const { ready, pharmacy, error, retry } = usePublicPharmacy(slug);
  const [language, setLanguage] = useState<Language>("en");

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEYS.language);
    if (stored === "en" || stored === "hi") {
      const timer = window.setTimeout(() => setLanguage(stored), 0);
      return () => window.clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language === "hi" ? "hi" : "en";
    return () => {
      document.documentElement.lang = "en";
    };
  }, [language]);

  const changeLanguage = (next: Language) => {
    setLanguage(next);
    try {
      window.localStorage.setItem(STORAGE_KEYS.language, next);
    } catch {
      // Language preference still applies for this visit.
    }
  };

  if (!ready) {
    return <PublicSkeleton />;
  }

  if (!pharmacy) {
    return <UnavailableState error={error} onRetry={retry} />;
  }

  return (
    <>
      <title>{`${pharmacy.name} · Public information page`}</title>
      <PharmacyPage
        pharmacy={pharmacy}
        language={language}
        onLanguageChange={changeLanguage}
      />
    </>
  );
}

/** The site itself. Also rendered as the live preview on the design screen. */
export function PharmacyPage({
  pharmacy,
  language,
  onLanguageChange,
}: {
  pharmacy: Pharmacy;
  language: Language;
  onLanguageChange: (language: Language) => void;
}) {
  const t = getDictionary(language);
  const { design } = pharmacy;
  const stock = (
    <MedicineBrowser pharmacy={pharmacy} language={language} t={t} />
  );

  return (
    <div
      className={cn(
        "min-h-dvh bg-paper-50 text-brand-950",
        design.hue !== null && "site-hue",
        design.tone !== "cream" && `site-tone-${design.tone}`,
      )}
      style={{ "--site-hue": design.hue ?? undefined } as CSSProperties}
    >
      {pharmacy.isDemo ? <DemoBar t={t} /> : null}
      <SiteHeader
        pharmacy={pharmacy}
        language={language}
        onLanguageChange={onLanguageChange}
        t={t}
      />
      {!pharmacy.isPublished || pharmacy.paused ? (
        <PreviewBanner paused={pharmacy.paused} />
      ) : null}
      <main>
        <Hero pharmacy={pharmacy} language={language} t={t} />
        {design.stockFirst ? stock : null}
        <InfoCards pharmacy={pharmacy} language={language} t={t} />
        {design.showNotice ? (
          <NoticeBand t={t} />
        ) : (
          <div className="h-12" aria-hidden="true" />
        )}
        {design.stockFirst ? null : stock}
        <VisitSection pharmacy={pharmacy} t={t} />
      </main>
      <SiteFooter pharmacy={pharmacy} t={t} />
    </div>
  );
}

function DemoBar({ t }: { t: Dictionary }) {
  return (
    <div className="bg-brand-950 text-white">
      <div className="container-page flex items-center justify-center gap-2 py-2.5 text-center text-[11.5px] font-semibold leading-5 text-white/80 sm:text-xs">
        <Sparkles
          aria-hidden="true"
          className="hidden size-3.5 shrink-0 text-amber-300 sm:block"
        />
        <p>{t.demoBar}</p>
      </div>
    </div>
  );
}

/** The pharmacy's own logo and name, not the platform's. */
function SiteLogo({
  pharmacy,
  inverted = false,
}: {
  pharmacy: Pharmacy;
  inverted?: boolean;
}) {
  return (
    <Link
      href={`/${pharmacy.slug}`}
      className="inline-flex min-w-0 items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500"
    >
      {pharmacy.design.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={pharmacy.design.logoUrl}
          alt=""
          className="size-10 shrink-0 rounded-xl bg-white object-contain"
        />
      ) : (
        <BrandMark
          className={cn(
            inverted && "bg-white/10 ring-1 ring-inset ring-white/15",
          )}
        />
      )}
      <span
        className={cn(
          "truncate text-[17px] font-extrabold tracking-[-0.03em]",
          inverted ? "text-white" : "text-brand-950",
        )}
      >
        {pharmacy.name}
      </span>
    </Link>
  );
}

function SiteHeader({
  pharmacy,
  language,
  onLanguageChange,
  t,
}: {
  pharmacy: Pharmacy;
  language: Language;
  onLanguageChange: (language: Language) => void;
  t: Dictionary;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-brand-950/8 bg-paper-50/85 backdrop-blur-xl">
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <SiteLogo pharmacy={pharmacy} />
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <span className="mr-1 hidden items-center gap-1.5 text-[11.5px] font-bold text-brand-950/45 lg:inline-flex">
            <span className="size-1.5 rounded-full bg-brand-500" />
            {t.publicPageLabel}
          </span>
          <LanguageToggle language={language} onChange={onLanguageChange} />
          <Link
            href="/admin/login"
            aria-label={t.ownerLogin}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-brand-950/10 bg-white/70 px-2.5 text-[11.5px] font-extrabold text-brand-900 shadow-sm transition hover:border-brand-700/25 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 sm:px-3.5"
          >
            <LockKeyhole className="size-3.5" />
            <span className="hidden sm:inline">{t.ownerLogin}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

function PreviewBanner({ paused }: { paused: boolean }) {
  return (
    <div className="border-b border-amber-300/50 bg-amber-50">
      <div className="container-page flex items-start gap-2.5 py-3 text-[12.5px] font-semibold leading-5 text-amber-900 sm:items-center">
        <Info className="mt-0.5 size-4 shrink-0 sm:mt-0" />
        {paused ? (
          <p>This website is paused, so visitors can&apos;t see it.</p>
        ) : (
        <p>
          Preview mode — this page is hidden from the public until you publish it
          in{" "}
          <Link
            href="/admin/profile"
            className="font-extrabold underline underline-offset-2"
          >
            Pharmacy profile
          </Link>
          .
        </p>
        )}
      </div>
    </div>
  );
}

function Hero({
  pharmacy,
  language,
  t,
}: {
  pharmacy: Pharmacy;
  language: Language;
  t: Dictionary;
}) {
  const [siteUrl, setSiteUrl] = useState("");
  const qrDataUrl = useQrDataUrl(siteUrl, { width: 520 });
  const dateLocale = localeFor(language);
  const fullAddress = getFullAddress(pharmacy);
  const telHref = getTelHref(pharmacy.phone);

  useEffect(() => {
    const timer = window.setTimeout(() => setSiteUrl(getPharmacyUrl(pharmacy.slug)), 0);
    return () => window.clearTimeout(timer);
  }, [pharmacy.slug]);

  const { showQr, tagline } = pharmacy.design;

  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,color-mix(in_srgb,var(--color-brand-200)_55%,transparent),transparent_55%),radial-gradient(ellipse_at_bottom_left,var(--color-paper-200),transparent_55%)]" />
        <div className="bg-dot-grid absolute inset-x-0 top-0 h-full opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent_75%)]" />
      </div>

      <div
        className={cn(
          "container-page relative grid items-center gap-12 pb-14 pt-10 sm:pt-14 lg:gap-14 lg:pb-20 lg:pt-20",
          showQr && "lg:grid-cols-[1.06fr_0.94fr]",
        )}
      >
        <div
          className={cn(
            "animate-fade-up",
            !showQr && "flex flex-col items-center text-center",
          )}
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-700/10 bg-white/80 px-3.5 py-1.5 text-[11.5px] font-extrabold text-brand-700 shadow-sm backdrop-blur">
            <MapPin className="size-3.5" />
            {t.eyebrow}
          </div>

          <h1 className="mt-5 text-balance text-[2.45rem] font-extrabold leading-[1.04] tracking-[-0.045em] text-brand-950 sm:text-[3.4rem] lg:text-[4.05rem]">
            {pharmacy.name}
          </h1>

          {tagline ? (
            <p className="mt-4 max-w-xl text-balance text-[17px] font-semibold leading-7 text-brand-800">
              {tagline}
            </p>
          ) : null}

          <p className="mt-5 flex max-w-xl items-start gap-2.5 text-[14.5px] leading-7 text-brand-950/65">
            <MapPin
              aria-hidden="true"
              className="mt-1 size-[18px] shrink-0 text-brand-600"
            />
            <span>{fullAddress}</span>
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="#stock"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-brand-800 px-6 text-sm font-extrabold text-white shadow-[0_18px_34px_-18px_rgba(16,28,70,0.75)] transition hover:bg-brand-900 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            >
              <Pill className="size-[17px]" />
              {t.viewStock}
              <ArrowDown className="size-4 opacity-70" />
            </a>
            {telHref ? (
              <a
                href={telHref}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-brand-950/10 bg-white/75 px-6 text-sm font-extrabold text-brand-900 shadow-sm backdrop-blur transition hover:border-brand-700/25 hover:bg-white active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
              >
                <PhoneCall className="size-[17px] text-brand-600" />
                {t.callPharmacy}
              </a>
            ) : null}
          </div>

          <p className="mt-5 flex items-start gap-2 text-[12.5px] font-semibold leading-5 text-brand-950/50">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-600" />
            {t.infoOnly}
          </p>
        </div>

        {showQr ? (
        <div className="relative mx-auto w-full max-w-[420px] animate-fade-up [animation-delay:120ms]">
          <div
            aria-hidden="true"
            className="absolute -inset-4 -z-10 rotate-2 rounded-3xl bg-brand-800/10"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-8 -right-6 -z-10 size-36 rounded-full bg-amber-300/25 blur-2xl"
          />

          <div className="relative overflow-hidden rounded-3xl border border-brand-900/10 bg-white p-3 shadow-lift">
            <div className="relative overflow-hidden rounded-3xl bg-brand-900 px-5 pb-11 pt-5 text-white sm:px-6 sm:pb-12 sm:pt-6">
              <div
                aria-hidden="true"
                className="absolute -right-12 -top-14 size-48 rounded-full bg-brand-600/45 blur-2xl"
              />
              <div
                aria-hidden="true"
                className="absolute -bottom-16 -left-10 size-40 rounded-full bg-brand-700/60 blur-2xl"
              />
              <svg
                aria-hidden="true"
                viewBox="0 0 120 120"
                className="absolute -bottom-7 right-4 hidden size-28 text-white/[0.06] sm:block"
                fill="none"
              >
                <path
                  d="M48 12h24v36h36v24H72v36H48V72H12V48h36V12Z"
                  fill="currentColor"
                />
              </svg>

              <div className="relative flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.15em] text-brand-100 ring-1 ring-inset ring-white/10">
                  <QrCode className="size-3.5 text-amber-300" />
                  {t.qrEyebrow}
                </span>
                <span className="grid size-8 place-items-center rounded-xl bg-white/10 ring-1 ring-inset ring-white/10">
                  <BrandMark className="size-6 rounded-xl bg-transparent shadow-none" />
                </span>
              </div>

              <h2 className="relative mt-5 text-balance text-[1.55rem] font-extrabold leading-[1.18] tracking-[-0.03em] sm:text-[1.7rem]">
                {t.qrTitle}
              </h2>
            </div>

            <div className="relative -mt-7 px-3 pb-6 sm:px-4 sm:pb-12">
              <div className="mx-auto w-fit rounded-3xl border border-brand-900/10 bg-white p-3 shadow-soft">
                {qrDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrDataUrl}
                    alt={`QR code for ${pharmacy.name}`}
                    width={520}
                    height={520}
                    className="size-44 object-contain sm:size-48"
                  />
                ) : (
                  <div className="grid size-44 place-items-center rounded-2xl bg-paper-50 text-brand-950/25 sm:size-48">
                    <QrCode className="size-16" strokeWidth={1.4} />
                  </div>
                )}
              </div>
              <p className="mx-auto mt-3 max-w-[300px] text-center text-[11.5px] font-bold leading-5 text-brand-950/50">
                {t.qrHint}
              </p>
              {siteUrl ? (
                <p className="mt-1 text-center text-[10.5px] font-semibold text-brand-950/30">
                  {siteUrl.replace(/^https?:\/\//, "")}
                </p>
              ) : null}
            </div>
          </div>

          <div className="absolute -bottom-5 -left-3 hidden items-center gap-2.5 rounded-2xl border border-brand-900/10 bg-white px-3.5 py-2.5 shadow-soft sm:flex">
            <span className="grid size-9 place-items-center rounded-xl bg-amber-50 text-amber-600">
              <CalendarClock className="size-[18px]" />
            </span>
            <div>
              <p className="text-[9.5px] font-extrabold uppercase tracking-[0.13em] text-brand-950/40">
                {t.stockCardTitle}
              </p>
              <p className="mt-0.5 text-xs font-extrabold text-brand-950">
                {formatDate(pharmacy.stockUpdatedAt, dateLocale)}
              </p>
            </div>
          </div>
        </div>
        ) : null}
      </div>
    </section>
  );
}

function CardIcon({
  children,
  tone = "green",
}: {
  children: ReactNode;
  tone?: "green" | "amber" | "cream";
}) {
  return (
    <span
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-2xl",
        tone === "green" && "bg-brand-50 text-brand-700",
        tone === "amber" && "bg-amber-50 text-amber-700",
        tone === "cream" && "bg-paper-100 text-brand-800",
      )}
    >
      {children}
    </span>
  );
}

function InfoCards({
  pharmacy,
  language,
  t,
}: {
  pharmacy: Pharmacy;
  language: Language;
  t: Dictionary;
}) {
  const counts = getCounts(pharmacy.medicines);
  const total = Math.max(pharmacy.medicines.length, 1);
  const dateLocale = localeFor(language);

  return (
    <section
      id="pharmacy-info"
      className="container-page scroll-mt-24 pb-5 sm:pb-6"
    >
      <div className="grid gap-4 md:grid-cols-3">
        <article className="flex h-full flex-col rounded-3xl border border-brand-950/8 bg-white p-5 shadow-soft sm:p-6">
          <div className="flex items-center gap-3">
            <CardIcon>
              <FileText className="size-[18px]" />
            </CardIcon>
            <h2 className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-brand-950/45">
              {t.licenceTitle}
            </h2>
          </div>

          <p className="mt-5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-brand-950/40">
            {t.licenceNumber}
          </p>
          <p className="mt-1 break-words text-[17px] font-extrabold leading-6 tracking-[-0.01em] text-brand-950">
            {pharmacy.licenceNumber || "—"}
          </p>

          <dl className="mt-4 space-y-2.5 border-t border-brand-950/8 pt-4 text-[12.5px] leading-5">
            <div className="flex items-start justify-between gap-4">
              <dt className="shrink-0 text-brand-950/50">{t.licenceHolder}</dt>
              <dd className="text-right font-bold text-brand-900">
                {pharmacy.licenceHolder || "—"}
              </dd>
            </div>
            {pharmacy.licenceValidUntil ? (
              <div className="flex items-start justify-between gap-4">
                <dt className="shrink-0 text-brand-950/50">{t.validUntil}</dt>
                <dd className="text-right font-bold text-brand-900">
                  {formatDateOnly(pharmacy.licenceValidUntil, dateLocale)}
                </dd>
              </div>
            ) : null}
            {pharmacy.issuingAuthority ? (
              <div className="flex items-start justify-between gap-4">
                <dt className="shrink-0 text-brand-950/50">{t.issuedBy}</dt>
                <dd className="text-right font-bold text-brand-900">
                  {pharmacy.issuingAuthority}
                </dd>
              </div>
            ) : null}
          </dl>
          <LicenceCopies pharmacyId={pharmacy.id} label={t.viewLicence} />
        </article>

        <article className="flex h-full flex-col rounded-3xl border border-brand-950/8 bg-white p-5 shadow-soft sm:p-6">
          <div className="flex items-center gap-3">
            <CardIcon tone="cream">
              <UserRoundCheck className="size-[18px]" />
            </CardIcon>
            <h2 className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-brand-950/45">
              {t.pharmacistTitle}
            </h2>
          </div>

          <div className="mt-5 flex items-center gap-4">
            <div className="relative size-[84px] shrink-0 overflow-hidden rounded-3xl bg-brand-100 ring-1 ring-brand-950/8">
              {pharmacy.pharmacistPhotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={pharmacy.pharmacistPhotoUrl}
                  alt={`${pharmacy.pharmacistName || "Registered pharmacist"} — ${t.pharmacistTitle}`}
                  className="size-full object-cover"
                />
              ) : (
                <span className="grid size-full place-items-center text-xl font-extrabold text-brand-700">
                  {(pharmacy.pharmacistName || "Rx").slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-[17px] font-extrabold leading-6 tracking-[-0.02em] text-brand-950">
                {pharmacy.pharmacistName || "—"}
              </h3>
              <p className="mt-1 text-[12px] leading-5 text-brand-950/55">
                {pharmacy.pharmacistQualification || t.pharmacistTitle}
              </p>
            </div>
          </div>

          <div className="mt-auto pt-4">
            <div className="rounded-xl bg-paper-50 px-3.5 py-2.5 ring-1 ring-inset ring-brand-950/6">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-brand-950/40">
                {t.registrationNo}
              </p>
              <p className="mt-0.5 break-words text-[13px] font-extrabold text-brand-900">
                {pharmacy.pharmacistRegistrationNumber || "—"}
              </p>
            </div>
          </div>
        </article>

        <article className="flex h-full flex-col rounded-3xl border border-brand-950/8 bg-white p-5 shadow-soft sm:p-6">
          <div className="flex items-center gap-3">
            <CardIcon tone="amber">
              <CalendarClock className="size-[18px]" />
            </CardIcon>
            <h2 className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-brand-950/45">
              {t.stockCardTitle}
            </h2>
          </div>

          <p className="mt-5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-brand-950/40">
            {t.updatedOn.replace(" {date}", "")}
          </p>
          <p className="mt-1 text-[22px] font-extrabold leading-7 tracking-[-0.03em] text-brand-950">
            {formatDate(pharmacy.stockUpdatedAt, dateLocale)}
          </p>
          <p className="mt-1 text-[12.5px] leading-5 text-brand-950/55">
            {t.stockCardSubtitle}
          </p>

          <div className="mt-auto pt-4">
            <div className="flex h-2 overflow-hidden rounded-full bg-brand-950/6">
              {STOCK_STATUSES.map((status) => (
                <span
                  key={status}
                  className={STATUS_META[status].bar}
                  style={{ width: `${(counts[status] / total) * 100}%` }}
                />
              ))}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {STOCK_STATUSES.map((status) => (
                <div
                  key={status}
                  className="rounded-xl bg-paper-50 px-2.5 py-2 ring-1 ring-inset ring-brand-950/6"
                >
                  <p className="flex items-start gap-1.5 text-[10px] font-bold leading-3.5 text-brand-950/50">
                    <span
                      className={cn(
                        "mt-0.5 size-1.5 shrink-0 rounded-full",
                        STATUS_META[status].dot,
                      )}
                    />
                    <span>{t.status[status]}</span>
                  </p>
                  <p className="mt-1.5 text-[19px] font-extrabold leading-6 tabular-nums text-brand-950">
                    {counts[status]}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

function NoticeBand({ t }: { t: Dictionary }) {
  const points = [t.noticePoint1, t.noticePoint2, t.noticePoint3];

  return (
    <section className="container-page pb-16 pt-11 lg:pb-20 lg:pt-14">
      <div className="relative overflow-hidden rounded-3xl bg-brand-900 px-6 py-8 text-white sm:px-9 lg:px-12 lg:py-10">
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-28 size-72 rounded-full bg-brand-600/35 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-32 left-1/3 size-72 rounded-full bg-amber-400/10 blur-3xl"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          className="absolute -bottom-8 right-6 size-36 text-white/[0.045]"
          fill="none"
        >
          <path
            d="M48 12h24v36h36v24H72v36H48V72H12V48h36V12Z"
            fill="currentColor"
          />
        </svg>

        <div className="relative max-w-2xl">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-amber-300">
            {t.noticeEyebrow}
          </p>
          <h2 className="mt-2 text-balance text-[1.65rem] font-extrabold leading-[1.15] tracking-[-0.03em] sm:text-[2rem]">
            {t.noticeTitle}
          </h2>
        </div>

        <div className="relative mt-7 grid gap-3.5 md:grid-cols-3">
          {points.map((point) => (
            <div
              key={point}
              className="flex gap-3 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-inset ring-white/10"
            >
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-amber-400 text-brand-950">
                <Check className="size-3.5" strokeWidth={3} />
              </span>
              <p className="text-[13px] leading-6 text-brand-50/85">{point}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function VisitSection({ pharmacy, t }: { pharmacy: Pharmacy; t: Dictionary }) {
  const telHref = getTelHref(pharmacy.phone);
  const directionsUrl = getDirectionsUrl(pharmacy);

  const links = [
    {
      href: "#pharmacy-info",
      label: t.onThisPageLicence,
      icon: FileText,
    },
    {
      href: "#pharmacy-info",
      label: t.onThisPagePharmacist,
      icon: UserRoundCheck,
    },
    {
      href: "#stock",
      label: t.onThisPageStock,
      icon: Pill,
    },
    {
      href: "#visit",
      label: t.onThisPageVisit,
      icon: MapPin,
    },
  ];

  return (
    <section className="container-page pb-16 lg:pb-24">
      <div className="grid gap-5 lg:grid-cols-[1.12fr_0.88fr]">
        <div
          id="visit"
          className="scroll-mt-24 rounded-3xl border border-brand-950/8 bg-white p-6 shadow-soft sm:p-9"
        >
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand-600">
            {t.visitEyebrow}
          </p>
          <h2 className="mt-2 text-balance text-[1.8rem] font-extrabold leading-[1.12] tracking-[-0.035em] text-brand-950 sm:text-[2.15rem]">
            {t.visitTitle}
          </h2>

          <div className="mt-7 grid gap-6 sm:grid-cols-[1.25fr_0.75fr]">
            <div className="flex items-start gap-3.5">
              <CardIcon tone="cream">
                <MapPin className="size-[18px]" />
              </CardIcon>
              <div className="min-w-0">
                <p className="text-[10.5px] font-extrabold uppercase tracking-[0.13em] text-brand-950/40">
                  {t.addressLabel}
                </p>
                <p className="mt-1.5 text-[14px] font-bold leading-6 text-brand-950/80">
                  {pharmacy.addressLine1}
                  {pharmacy.addressLine2 ? (
                    <>
                      <br />
                      {pharmacy.addressLine2}
                    </>
                  ) : null}
                  <br />
                  {pharmacy.city}, {pharmacy.state} {pharmacy.pincode}
                </p>
              </div>
            </div>

            {pharmacy.phone ? (
              <div className="flex items-start gap-3.5">
                <CardIcon>
                  <Phone className="size-[18px]" />
                </CardIcon>
                <div className="min-w-0">
                  <p className="text-[10.5px] font-extrabold uppercase tracking-[0.13em] text-brand-950/40">
                    {t.phoneLabel}
                  </p>
                  <a
                    href={telHref}
                    className="mt-1.5 inline-block text-[14px] font-extrabold leading-6 text-brand-950/80 underline decoration-brand-950/20 underline-offset-4 transition hover:text-brand-700"
                  >
                    {displayPhone(pharmacy.phone)}
                  </a>
                </div>
              </div>
            ) : null}
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href={directionsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-brand-800 px-5 text-sm font-extrabold text-white shadow-[0_18px_34px_-18px_rgba(16,28,70,0.75)] transition hover:bg-brand-900 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            >
              <Navigation className="size-4" />
              {t.directions}
              <ArrowUpRight className="size-4 opacity-70" />
            </a>
            {telHref ? (
              <a
                href={telHref}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-brand-950/10 bg-paper-50 px-5 text-sm font-extrabold text-brand-900 transition hover:border-brand-700/25 hover:bg-white active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
              >
                <PhoneCall className="size-4 text-brand-600" />
                {t.callNow}
              </a>
            ) : null}
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border border-brand-950/8 bg-paper-200 p-6 sm:p-8">
          <div
            aria-hidden="true"
            className="bg-dot-grid pointer-events-none absolute inset-0 opacity-55"
          />
          <div className="relative">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-2xl bg-white/75 text-brand-800 shadow-sm">
                <List className="size-[18px]" />
              </span>
              <h2 className="text-[17px] font-extrabold tracking-[-0.02em] text-brand-950">
                {t.onThisPage}
              </h2>
            </div>

            <nav aria-label={t.onThisPage} className="mt-5 space-y-2">
              {links.map((link) => {
                const Icon = link.icon;
                return (
                  <a
                    key={link.label}
                    href={link.href}
                    className="group flex items-center gap-3 rounded-2xl bg-white/70 px-3.5 py-3 text-[13px] font-extrabold text-brand-900 ring-1 ring-inset ring-brand-950/6 backdrop-blur-sm transition hover:bg-white hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">{link.label}</span>
                    <ChevronRight className="size-4 text-brand-950/25 transition group-hover:translate-x-0.5 group-hover:text-brand-700" />
                  </a>
                );
              })}
            </nav>

            <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-brand-900 px-3.5 py-3 text-white">
              <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-300" />
              <p className="text-[11.5px] font-semibold leading-5 text-white/75">
                {t.infoOnly}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function SiteFooter({ pharmacy, t }: { pharmacy: Pharmacy; t: Dictionary }) {
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden bg-brand-950 text-white">
      <div
        aria-hidden="true"
        className="absolute -right-32 -top-40 size-[420px] rounded-full bg-brand-700/25 blur-3xl"
      />
      <div className="container-page relative py-12 lg:py-16">
        <div className="grid gap-9 lg:grid-cols-[0.72fr_1.28fr] lg:gap-16">
          <div>
            <SiteLogo pharmacy={pharmacy} inverted />
            <p className="mt-4 max-w-[270px] text-[13px] leading-6 text-white/50">
              {t.publicPageLabel}
              {"\u00a0· "}
              {t.eyebrow}
            </p>
          </div>

          <div>
            <p className="text-[13px] leading-6 text-white/65">
              {fillTemplate(t.footerInfo, { name: pharmacy.name })}
            </p>

            {pharmacy.isDemo ? (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-amber-400/10 p-3.5 ring-1 ring-inset ring-amber-300/20">
                <Info className="mt-0.5 size-4 shrink-0 text-amber-300" />
                <p className="text-xs leading-5 text-amber-100/80">
                  {t.footerDemo}
                </p>
              </div>
            ) : null}

            <p className="mt-4 text-[13px] font-bold leading-6 text-white/80">
              {t.footerSource}{" "}
              <a
                href={`mailto:${COMPANY.email}?subject=${encodeURIComponent(`Problem with ${getPharmacyUrl(pharmacy.slug) || pharmacy.slug}`)}`}
                className="underline underline-offset-2 hover:text-white"
              >
                {t.reportPage}
              </a>
            </p>

            <p className="mt-2 text-[11.5px] leading-5 text-white/55">
              {t.footerRights}
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-white/10 pt-6 text-[11.5px] font-semibold text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {pharmacy.name} ·{" "}
            <Link href="/" className="underline underline-offset-2">
              FrevoPharma
            </Link>
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {pharmacy.isDemo ? (
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-white/55">
                Demo data
              </span>
            ) : null}
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1.5 rounded-lg font-extrabold text-white/70 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-400"
            >
              <LockKeyhole className="size-3.5" />
              {t.ownerLogin}
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function PublicSkeleton() {
  return (
    <div className="min-h-dvh bg-paper-50">
      <div className="h-9 bg-brand-950" />
      <div className="border-b border-brand-950/8 bg-paper-50">
        <div className="container-page flex h-16 items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="size-10 rounded-xl bg-brand-700/15" />
            <span className="h-5 w-28 animate-pulse rounded-lg bg-brand-950/10" />
          </div>
          <span className="h-9 w-24 animate-pulse rounded-full bg-brand-950/8" />
        </div>
      </div>
      <div className="container-page grid items-center gap-12 py-12 lg:grid-cols-2 lg:py-20">
        <div>
          <span className="block h-7 w-44 animate-pulse rounded-full bg-brand-950/8" />
          <span className="mt-6 block h-14 w-full max-w-lg animate-pulse rounded-2xl bg-brand-950/10" />
          <span className="mt-3 block h-14 w-2/3 animate-pulse rounded-2xl bg-brand-950/10" />
          <span className="mt-6 block h-5 w-full max-w-md animate-pulse rounded-lg bg-brand-950/8" />
          <div className="mt-8 flex gap-3">
            <span className="h-12 w-48 animate-pulse rounded-2xl bg-brand-950/10" />
            <span className="h-12 w-40 animate-pulse rounded-2xl bg-brand-950/8" />
          </div>
        </div>
        <div className="mx-auto h-[430px] w-full max-w-[400px] animate-pulse rounded-3xl bg-white shadow-soft" />
      </div>
      <div className="container-page flex items-center justify-center gap-2 pb-10 text-xs font-semibold text-brand-950/40">
        <Spinner className="size-4" />
        Loading public information…
      </div>
    </div>
  );
}

function UnavailableState({
  error,
  onRetry,
}: {
  error: string | null;
  onRetry: () => void;
}) {
  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-paper-50 px-5 py-12">
      <div
        aria-hidden="true"
        className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
      />
      <div className="relative w-full max-w-lg rounded-3xl border border-brand-950/8 bg-white p-7 text-center shadow-lift sm:p-10">
        <div className="flex justify-center">
          <Logo />
        </div>
        <span className="mx-auto mt-8 grid size-14 place-items-center rounded-2xl bg-amber-50 text-amber-700">
          <ShieldAlert className="size-6" />
        </span>
        <h1 className="mt-5 text-balance text-2xl font-extrabold tracking-[-0.03em] text-brand-950">
          This pharmacy page isn&apos;t available right now
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-brand-950/60">
          It may be hidden by the pharmacy, or the public page hasn&apos;t been
          set up yet. If you are the owner, sign in to check the page status.
        </p>

        {error ? (
          <p className="mx-auto mt-4 max-w-sm break-words rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs leading-5 text-rose-700 ring-1 ring-inset ring-rose-600/10">
            {error}
          </p>
        ) : null}

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-brand-800 px-5 text-sm font-extrabold text-white transition hover:bg-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            <RefreshCw className="size-4" />
            Try again
          </button>
          <Link
            href="/admin/login"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-brand-950/10 bg-paper-50 px-5 text-sm font-extrabold text-brand-900 transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            Owner login
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
