import { STORAGE_KEYS } from "../constants";
import { parseDesign } from "../design";
import { createSeedPharmacy } from "../seed";
import type { AppUser, Pharmacy, SiteRequest } from "../types";

export const DEMO_UPDATED_EVENT = "frevopharma:demo-updated";

export function readLocalPharmacy(): Pharmacy {
  const seed = createSeedPharmacy();
  if (typeof window === "undefined") return seed;

  const raw = window.localStorage.getItem(STORAGE_KEYS.pharmacy);
  if (!raw) return seed;

  try {
    const parsed = JSON.parse(raw) as Partial<Pharmacy>;
    if (!parsed || !Array.isArray(parsed.medicines)) return seed;

    return {
      ...seed,
      ...parsed,
      showPurchasePrice: parsed.showPurchasePrice ?? Boolean(parsed.inHospital),
      showSalePrice: parsed.showSalePrice ?? Boolean(parsed.inHospital),
      design: parseDesign(parsed.design),
      // Stock saved before quantities had a third status, "low_stock".
      medicines: parsed.medicines.map((medicine) => ({
        ...medicine,
        status: medicine.status === "out_of_stock" ? "out_of_stock" : "in_stock",
        quantity: medicine.quantity ?? null,
      })),
    };
  } catch {
    return seed;
  }
}

/** Id of a browser-only account made on /signup while in demo mode. */
export const LOCAL_OWNER_ID = "local-owner";

export function readLocalList<T>(key: string): T[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function writeLocalList<T>(key: string, list: T[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(list));
  } catch {
    throw new Error("Browser storage is full. Delete some photos first.");
  }
}

/** A signed-up owner gets the approved site requested with their email. */
export function readOwnLocalPharmacy(): Pharmacy | null {
  const pharmacy = readLocalPharmacy();
  const user = readLocalUser();
  if (user?.id !== LOCAL_OWNER_ID) return pharmacy;
  return readLocalList<SiteRequest>(STORAGE_KEYS.requests).some(
    (request) =>
      request.status === "approved" &&
      request.slug === pharmacy.slug &&
      request.email === user.email.toLowerCase(),
  )
    ? pharmacy
    : null;
}

export function writeLocalPharmacy(pharmacy: Pharmacy) {
  try {
    window.localStorage.setItem(STORAGE_KEYS.pharmacy, JSON.stringify(pharmacy));
  } catch {
    throw new Error(
      "Browser storage is full. Try a smaller photo or reset the demo data.",
    );
  }
  window.dispatchEvent(new CustomEvent(DEMO_UPDATED_EVENT));
}

export function readLocalUser(): AppUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.auth);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AppUser>;
    if (!parsed.email) return null;
    return { id: parsed.id || "demo-owner", email: parsed.email };
  } catch {
    return null;
  }
}

export function writeLocalUser(user: AppUser | null) {
  if (user) {
    window.localStorage.setItem(STORAGE_KEYS.auth, JSON.stringify(user));
  } else {
    window.localStorage.removeItem(STORAGE_KEYS.auth);
  }
}

export function clearLocalPharmacy() {
  window.localStorage.removeItem(STORAGE_KEYS.pharmacy);
}
