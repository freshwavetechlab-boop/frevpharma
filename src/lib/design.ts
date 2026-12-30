import type { Design } from "./types";

export const DEFAULT_DESIGN: Design = {
  hue: null,
  tone: "cream",
  logoUrl: "",
  tagline: "",
  showQr: true,
  showNotice: true,
  stockFirst: false,
};

export const TAGLINE_MAX = 160;

/** Owner-supplied JSON is untrusted: anything unexpected becomes the default. */
export function parseDesign(value: unknown): Design {
  const raw = (value && typeof value === "object" ? value : {}) as Record<
    string,
    unknown
  >;
  const flag = (key: "showQr" | "showNotice" | "stockFirst") =>
    typeof raw[key] === "boolean" ? (raw[key] as boolean) : DEFAULT_DESIGN[key];

  return {
    hue:
      typeof raw.hue === "number" && raw.hue >= 0 && raw.hue <= 360
        ? raw.hue
        : null,
    tone: raw.tone === "white" || raw.tone === "tint" ? raw.tone : "cream",
    logoUrl: typeof raw.logoUrl === "string" ? raw.logoUrl : "",
    tagline:
      typeof raw.tagline === "string" ? raw.tagline.slice(0, TAGLINE_MAX) : "",
    showQr: flag("showQr"),
    showNotice: flag("showNotice"),
    stockFirst: flag("stockFirst"),
  };
}

// Addresses the platform needs for itself. Keep in step with the
// is_allowed_slug() function in supabase/migrations (design.test.mjs
// checks this).
export const RESERVED_SLUGS = [
  "about", "account", "admin", "api", "app", "assets", "auth", "blog",
  "contact", "dashboard", "frevo", "help", "home", "login", "frevopharma",
  "preview", "pricing", "privacy", "public", "settings", "signin", "signup",
  "start", "static", "support", "team", "terms", "www",
];

export function slugify(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 40)
    .replace(/^-+|-+$/g, "");
}

/** Returns a message when the address can't be used, otherwise null. */
export function getSlugError(slug: string) {
  if (slug.length < 3 || slug.length > 40) return "Use 3 to 40 characters.";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    return "Use small letters, numbers and single hyphens only.";
  }
  if (slug === "demo" || RESERVED_SLUGS.includes(slug)) {
    return "This address is reserved. Please choose another.";
  }
  return null;
}
