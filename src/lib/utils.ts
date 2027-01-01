import clsx, { type ClassValue } from "clsx";
import { todayInIndia } from "./dates.ts";
import type { Translate } from "./i18n.ts";
import type { Medicine, Pharmacy, StockStatus } from "./types";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

const IST = "Asia/Kolkata";

export type DateLocale = "en-IN" | "hi-IN" | "hi-IN-u-nu-latn";

export function formatDate(value: string | Date, locale: DateLocale = "en-IN") {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: IST,
  }).format(date);
}

export function formatLongDate(
  value: string | Date,
  locale: DateLocale = "en-IN",
) {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: IST,
  }).format(date);
}

export function formatDateTime(
  value: string | Date,
  locale: DateLocale = "en-IN",
) {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: IST,
  }).format(date);
}

/** A YYYY-MM-DD date input value should not shift a day when displayed in IST. */
export function formatDateOnly(value: string, locale: DateLocale = "en-IN") {
  if (!value) return "—";
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return value;
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function getStockUpdateInfo(stockUpdatedAt: string, now = new Date()) {
  const updated = new Date(stockUpdatedAt);
  const nextDue = new Date(updated.getTime() + 7 * 24 * 60 * 60 * 1000);
  const diffMs = Math.max(0, now.getTime() - updated.getTime());
  const hours = Math.floor(diffMs / (60 * 60 * 1000));
  const days = Math.floor(hours / 24);
  const progress = Math.min(
    100,
    Math.max(3, (diffMs / (7 * 24 * 60 * 60 * 1000)) * 100),
  );

  return {
    updated,
    nextDue,
    isDue: now.getTime() >= nextDue.getTime(),
    days,
    hours,
    progress,
  };
}

export function formatRelativeUpdate(stockUpdatedAt: string, t: Translate) {
  const { hours, days } = getStockUpdateInfo(stockUpdatedAt);
  if (hours < 1) return t("just now");
  if (hours < 24) {
    return t(hours === 1 ? "{count} hour ago" : "{count} hours ago", { count: hours });
  }
  return t(days === 1 ? "{count} day ago" : "{count} days ago", { count: days });
}

export function addDays(value: Date, days: number) {
  const next = new Date(value);
  next.setDate(next.getDate() + days);
  return next;
}

export function getCounts(medicines: Medicine[]): Record<StockStatus, number> {
  return medicines.reduce<Record<StockStatus, number>>(
    (counts, medicine) => {
      counts[medicine.status] += 1;
      return counts;
    },
    { in_stock: 0, out_of_stock: 0 },
  );
}

/** "40 packs", or nothing when the pharmacy gave no quantity. */
export function formatQuantity(quantity: number | null, t: Translate) {
  if (quantity == null) return "";
  return quantity === 1
    ? t("1 pack")
    : t("{count} packs", { count: quantity.toLocaleString("en-IN") });
}

/** Rupees or a quantity, typed by a person or read from a file. Null when blank, NaN when invalid. */
export function parsePrice(value: string) {
  const text = value.trim().replace(/^(₹|rs\.?|inr)\s*/i, "");
  if (!text) return null;
  // Commas must sit where Indian or Western grouping puts them, so "12,50"
  // is refused instead of becoming 1250.
  if (!/^(\d+|\d{1,3}(,\d{2})*,\d{3}|\d{1,3}(,\d{3})+)(\.\d+)?$/.test(text)) {
    return NaN;
  }
  const price = Math.round(Number(text.replaceAll(",", "")) * 100) / 100;
  return price < 10_000_000 ? price : NaN;
}

export function formatPrice(price: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(price);
}

export function isPriceListed(medicine: Medicine, pharmacy: Pharmacy) {
  return (
    medicine.manufacturer.trim() !== "" &&
    (!pharmacy.showPurchasePrice || medicine.purchasePrice != null) &&
    (!pharmacy.showSalePrice || medicine.salePrice != null)
  );
}

export function getFullAddress(pharmacy: Pharmacy) {
  return [
    pharmacy.addressLine1,
    pharmacy.addressLine2,
    pharmacy.city,
    pharmacy.state,
    pharmacy.pincode,
  ]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");
}

export function getDirectionsUrl(pharmacy: Pharmacy) {
  const query = encodeURIComponent(`${pharmacy.name}, ${getFullAddress(pharmacy)}`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

export function getTelHref(phone: string) {
  const digits = phone.replace(/[^\d+]/g, "");
  if (!digits) return "";
  if (digits.startsWith("+")) return `tel:${digits}`;
  if (digits.length === 10) return `tel:+91${digits}`;
  return `tel:${digits}`;
}

export function getSiteOrigin() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  if (typeof window !== "undefined") return window.location.origin;
  return "";
}

/** Public address of one pharmacy's site, e.g. https://your-domain.com/sharma */
export function getPharmacyUrl(slug: string) {
  const origin = getSiteOrigin();
  return origin ? `${origin}/${slug}` : "";
}

export function getPageChecks(pharmacy: Pharmacy) {
  return {
    licence: Boolean(
      pharmacy.licenceNumber.trim() && pharmacy.licenceHolder.trim(),
    ),
    licenceExpired:
      pharmacy.licenceValidUntil !== "" &&
      pharmacy.licenceValidUntil < todayInIndia(),
    address: [
      pharmacy.addressLine1,
      pharmacy.city,
      pharmacy.state,
      pharmacy.pincode,
    ].every((part) => part.trim()),
    pharmacist: Boolean(
      pharmacy.pharmacistName.trim() &&
        pharmacy.pharmacistRegistrationNumber.trim() &&
        pharmacy.pharmacistPhotoUrl,
    ),
    stock:
      pharmacy.medicines.length > 0 &&
      !getStockUpdateInfo(pharmacy.stockUpdatedAt).isDue,
    unpriced: pharmacy.medicines.filter((item) => !isPriceListed(item, pharmacy)).length,
    published: pharmacy.isPublished && !pharmacy.paused,
  };
}

export function makeId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function sortMedicines(medicines: Medicine[]) {
  return medicines;
}
