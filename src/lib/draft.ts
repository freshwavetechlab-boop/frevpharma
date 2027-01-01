import { STORAGE_KEYS } from "./constants";
import { cleanPhone } from "./dates";
import { parseDesign } from "./design";
import type { Design } from "./types";

/** What a visitor has filled in so far, kept in their browser until they send it. */
export interface Draft {
  ownerName: string;
  email: string;
  phone: string;
  address: string;
  name: string;
  city: string;
  state: string;
  pincode: string;
  design: Design;
}

export function readDraft(): Draft {
  let raw: Partial<Record<keyof Draft, unknown>> = {};
  try {
    raw = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.draft) ?? "{}") ?? {};
  } catch {
    // Start again with an empty draft.
  }
  const text = (key: keyof Draft) => {
    const value = raw[key];
    return typeof value === "string" ? value : "";
  };
  return {
    ownerName: text("ownerName"),
    email: text("email"),
    phone: text("phone"),
    address: text("address"),
    name: text("name"),
    city: text("city"),
    state: text("state"),
    pincode: text("pincode"),
    design: parseDesign(raw.design),
  };
}

export function saveDraft(draft: Draft) {
  try {
    window.localStorage.setItem(STORAGE_KEYS.draft, JSON.stringify(draft));
  } catch {
    // The design still works until the tab is closed.
  }
}

export const isEmail = (value: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);

/** The first problem with someone's contact details, or null. */
export function getContactError(
  contact: Pick<Draft, "ownerName" | "email" | "phone" | "address">,
) {
  if (!contact.ownerName.trim()) return "Enter your full name.";
  if (!isEmail(contact.email.trim())) {
    return "Enter a valid email address.";
  }
  if (!cleanPhone(contact.phone)) return "Enter a 10-digit mobile number.";
  if (!contact.address.trim()) return "Enter your pharmacy's address.";
  return null;
}
