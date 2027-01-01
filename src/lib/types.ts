export type StockStatus = "in_stock" | "out_of_stock";

export type StoreMode = "demo" | "supabase";

export interface Medicine {
  id: string;
  name: string;
  genericName: string;
  manufacturer: string;
  packSize: string;
  category: string;
  status: StockStatus;
  /** Packs on the shelf, or null when not given or out of stock. */
  quantity: number | null;
  prescriptionRequired: boolean;
  /** Rupees per pack. */
  purchasePrice: number | null;
  salePrice: number | null;
}

export type MedicineInput = Omit<Medicine, "id">;

/** How the owner wants their public page to look. */
export interface Design {
  /** Brand hue in degrees, or null for the default navy. */
  hue: number | null;
  tone: "cream" | "white" | "tint";
  logoUrl: string;
  tagline: string;
  showQr: boolean;
  stockFirst: boolean;
}

export interface Pharmacy {
  id: string;
  slug: string;
  name: string;
  licenceType: string;
  inHospital: boolean;
  showPurchasePrice: boolean;
  showSalePrice: boolean;
  licenceNumber: string;
  licenceHolder: string;
  licenceValidUntil: string;
  issuingAuthority: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  pharmacistName: string;
  pharmacistRegistrationNumber: string;
  pharmacistQualification: string;
  pharmacistPhotoUrl: string;
  /** Whether the payment that lets the site go public is confirmed. */
  activation: RequestStatus;
  isPublished: boolean;
  isDemo: boolean;
  /** Set by the team; hides the site whatever the owner chose. */
  paused: boolean;
  design: Design;
  stockUpdatedAt: string;
  medicines: Medicine[];
}

/** registered: has a login, not paid. pending: paid, waiting for the team. */
export type RequestStatus = "registered" | "pending" | "approved" | "declined";

export interface SiteRequestInput {
  slug: string;
  pharmacyName: string;
  city: string;
  state: string;
  pincode: string;
  address: string;
  ownerName: string;
  phone: string;
  email: string;
  design: Design;
}

/** Someone who previewed a design, for the team to follow up. */
export interface DesignLead {
  phone: string;
  email: string;
  name: string;
  city: string;
  state: string;
  pincode: string;
  updatedAt: string;
}

/** The private record of a registered customer. */
export interface SiteRequest extends SiteRequestInput {
  id: string;
  paymentRef: string;
  /** What the owner says they paid. Null for payments sent without it. */
  paymentAmount: number | null;
  status: RequestStatus;
  paidUntil: string;
  createdAt: string;
  /** Null until the owner logs in for the first time. */
  site: {
    id: string;
    isPublished: boolean;
    paused: boolean;
  } | null;
}

export type FileKind = "licence" | "stock";

export interface PharmacyFile {
  id: string;
  kind: FileKind;
  label: string;
  /** YYYY-MM-DD */
  takenOn: string;
  isPublic: boolean;
  isPdf: boolean;
  /** Storage path, or the id in demo mode. */
  path: string;
  /** Short-lived link that opens the file. */
  url: string;
}

/** One of the websites of a login. */
export type OwnSite = Pick<Pharmacy, "slug" | "name">;

export interface AppUser {
  id: string;
  email: string;
}
