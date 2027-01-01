import type { PharmacyFile } from "../types";

// Temporary samples for the demo pharmacy, all watermarked SAMPLE. To remove
// them, delete this file, public/demo-documents and their uses in files.ts.

export const DEMO_PHARMACY_ID = "00000000-0000-4000-8000-000000000001";

export const DEMO_DOCUMENTS: (PharmacyFile & { pharmacyId: string })[] = [
  ["form-20", "Drug licence, Form 20 (sample)"],
  ["form-21", "Drug licence, Form 21 (sample)"],
  ["pharmacist-registration", "Pharmacist registration (sample)"],
  ["gst-registration", "GST registration (sample)"],
].map(([id, label]) => ({
  id,
  label,
  kind: "licence",
  takenOn: "2026-12-31",
  isPublic: true,
  isPdf: false,
  path: id,
  url: `/demo-documents/${id}.svg`,
  pharmacyId: DEMO_PHARMACY_ID,
}));
