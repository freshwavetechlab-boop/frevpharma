import type { StockStatus } from "./types";

export const STORAGE_KEYS = {
  pharmacy: "frevopharma_demo_pharmacy_v1",
  auth: "frevopharma_demo_auth_v1",
  language: "frevopharma_language_v1",
  draft: "frevopharma_draft_v1",
  requests: "frevopharma_demo_requests_v1",
  files: "frevopharma_demo_files_v1",
} as const;

/** The company that runs FrevoPharma and receives payments. */
export const COMPANY = {
  name: "Frevo Technologies LLP",
  shortName: "Frevo Technologies",
  url: "https://www.frevotechnologies.in/",
  email: "info@frevo.co.in",
  whatsapp: "919599377709",
} as const;

export const DEMO_CREDENTIALS = {
  email: "owner@demo.frevopharma.in",
  password: "demo1234",
} as const;

export const CATEGORIES = [
  "Fever & Pain",
  "Diabetes Care",
  "Heart Care",
  "Antibiotics",
  "Respiratory",
  "Digestive Care",
  "Vitamins & Supplements",
  "Baby & Mother Care",
  "Skin Care",
  "Devices & First Aid",
] as const;

export const STOCK_STATUSES: StockStatus[] = [
  "in_stock",
  "low_stock",
  "out_of_stock",
];

export const STATUS_META: Record<
  StockStatus,
  {
    label: string;
    dot: string;
    badge: string;
    solid: string;
    bar: string;
  }
> = {
  in_stock: {
    label: "In stock",
    dot: "bg-emerald-500",
    badge:
      "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15",
    solid: "bg-emerald-600 text-white",
    bar: "bg-emerald-500",
  },
  low_stock: {
    label: "Low stock",
    dot: "bg-amber-500",
    badge: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20",
    solid: "bg-amber-500 text-white",
    bar: "bg-amber-400",
  },
  out_of_stock: {
    label: "Out of stock",
    dot: "bg-rose-500",
    badge: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/15",
    solid: "bg-rose-600 text-white",
    bar: "bg-rose-400",
  },
};

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

export const LICENCE_TYPES = [
  "Retail Sale Licence (20/21)",
  "Other",
];

/** The only documents an owner can upload. The database has the same list. */
export const DOCUMENT_TYPES = [
  "Drug licence, Form 20",
  "Drug licence, Form 21",
  "Drug licence, Form 20F (Schedule X)",
  "Drug licence retention receipt",
  "Pharmacist registration certificate",
  "GST registration certificate",
  "Shop registration certificate",
  "FSSAI licence",
];
