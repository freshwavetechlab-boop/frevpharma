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
  /** Rupees per pack; only hospital pharmacies fill these in. */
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
  /** Inside a hospital: purchase and sale prices are shown publicly. */
  inHospital: boolean;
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
  isPublished: boolean;
  isDemo: boolean;
  /** Set by the team; hides the site whatever the owner chose. */
  paused: boolean;
  design: Design;
  stockUpdatedAt: string;
  medicines: Medicine[];
}

export type RequestStatus = "pending" | "approved" | "declined";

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
  paymentRef: string;
  /** The payment screenshot, as a small JPEG data: URL. */
  paymentProof: string;
}

/** A visitor's request; once approved, also the private customer record. */
export interface SiteRequest extends Omit<SiteRequestInput, "paymentProof"> {
  id: string;
  status: RequestStatus;
  paidUntil: string;
  createdAt: string;
  /** The approved site, or null while there isn't one. */
  site: {
    id: string;
    claimed: boolean;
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

export interface AppUser {
  id: string;
  email: string;
}
