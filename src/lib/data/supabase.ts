import type { SupabaseClient } from "@supabase/supabase-js";
import { parseDesign } from "../design";
import type { StockRow } from "../stock-import";
import type {
  Medicine,
  MedicineInput,
  OwnSite,
  Pharmacy,
  RequestStatus,
  StockStatus,
} from "../types";

interface PharmacyRow {
  id: string;
  owner_id: string | null;
  slug: string;
  name: string;
  licence_type: string;
  in_hospital: boolean;
  show_purchase_price: boolean;
  show_sale_price: boolean;
  licence_number: string;
  licence_holder: string;
  licence_valid_until: string | null;
  issuing_authority: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  pharmacist_name: string;
  pharmacist_registration_number: string;
  pharmacist_qualification: string;
  pharmacist_photo_url: string;
  activation: RequestStatus;
  is_published: boolean;
  is_demo: boolean;
  paused: boolean;
  design: unknown;
  stock_updated_at: string;
}

interface MedicineRow {
  id: string;
  name: string;
  generic_name: string;
  manufacturer: string;
  pack_size: string;
  category: string;
  status: StockStatus;
  quantity: number | null;
  prescription_required: boolean;
  purchase_price: number | null;
  sale_price: number | null;
  sort_order: number;
}

function mapMedicine(row: MedicineRow): Medicine {
  return {
    id: row.id,
    name: row.name,
    genericName: row.generic_name ?? "",
    manufacturer: row.manufacturer ?? "",
    packSize: row.pack_size ?? "",
    category: row.category ?? "Fever & Pain",
    status: row.status,
    quantity: row.quantity,
    prescriptionRequired: Boolean(row.prescription_required),
    purchasePrice: row.purchase_price,
    salePrice: row.sale_price,
  };
}

function mapPharmacy(row: PharmacyRow, medicines: Medicine[]): Pharmacy {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    licenceType: row.licence_type ?? "",
    inHospital: Boolean(row.in_hospital),
    showPurchasePrice: Boolean(row.show_purchase_price),
    showSalePrice: Boolean(row.show_sale_price),
    licenceNumber: row.licence_number ?? "",
    licenceHolder: row.licence_holder ?? "",
    licenceValidUntil: row.licence_valid_until ?? "",
    issuingAuthority: row.issuing_authority ?? "",
    addressLine1: row.address_line1 ?? "",
    addressLine2: row.address_line2 ?? "",
    city: row.city ?? "",
    state: row.state ?? "",
    pincode: row.pincode ?? "",
    phone: row.phone ?? "",
    pharmacistName: row.pharmacist_name ?? "",
    pharmacistRegistrationNumber: row.pharmacist_registration_number ?? "",
    pharmacistQualification: row.pharmacist_qualification ?? "",
    pharmacistPhotoUrl: row.pharmacist_photo_url ?? "",
    activation: row.activation,
    isPublished: Boolean(row.is_published),
    isDemo: Boolean(row.is_demo),
    paused: Boolean(row.paused),
    design: parseDesign(row.design),
    stockUpdatedAt: row.stock_updated_at,
    medicines,
  };
}

async function hydratePharmacy(
  supabase: SupabaseClient,
  row: PharmacyRow,
): Promise<Pharmacy> {
  // Supabase returns at most 1,000 rows a time; large hospitals list more.
  const medicines: Medicine[] = [];
  for (;;) {
    const { data, error } = await supabase
      // Leaves out prices that the pharmacy doesn't publish.
      .rpc("list_medicines", { p_pharmacy_id: row.id })
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(medicines.length, medicines.length + 999);

    if (error) throw new Error(error.message);
    const page = (data ?? []) as MedicineRow[];
    medicines.push(...page.map(mapMedicine));
    if (page.length < 1000) break;
  }

  return mapPharmacy(row, medicines);
}

// Row level security hides unpublished sites from everyone but their owner,
// who gets them back here as a preview.
export async function fetchSupabasePublicPharmacy(
  supabase: SupabaseClient,
  slug: string,
): Promise<Pharmacy | null> {
  const { data, error } = await supabase
    .from("pharmacies")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  return hydratePharmacy(supabase, data as PharmacyRow);
}

/** The owner's websites, oldest first, and the one at `slug` or else the first. */
export async function fetchSupabaseOwnSites(
  supabase: SupabaseClient,
  ownerId: string,
  slug: string,
): Promise<{ sites: OwnSite[]; pharmacy: Pharmacy | null }> {
  const { data, error } = await supabase
    .from("pharmacies")
    .select("*")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  const rows = (data ?? []) as PharmacyRow[];
  const row = rows.find((item) => item.slug === slug) ?? rows[0];
  return {
    sites: rows.map((item) => ({ slug: item.slug, name: item.name })),
    pharmacy: row ? await hydratePharmacy(supabase, row) : null,
  };
}

/** Creates the sites that were registered with this user's email. */
export async function claimSupabaseSite(supabase: SupabaseClient) {
  const { error } = await supabase.rpc("claim_site");
  if (error) throw new Error(error.message);
}

function profilePatchToRow(patch: Partial<Pharmacy>) {
  const row: Record<string, unknown> = {};

  const map: Array<[keyof Pharmacy, string]> = [
    ["name", "name"],
    ["licenceType", "licence_type"],
    ["inHospital", "in_hospital"],
    ["showPurchasePrice", "show_purchase_price"],
    ["showSalePrice", "show_sale_price"],
    ["licenceNumber", "licence_number"],
    ["licenceHolder", "licence_holder"],
    ["issuingAuthority", "issuing_authority"],
    ["addressLine1", "address_line1"],
    ["addressLine2", "address_line2"],
    ["city", "city"],
    ["state", "state"],
    ["pincode", "pincode"],
    ["phone", "phone"],
    ["pharmacistName", "pharmacist_name"],
    ["pharmacistRegistrationNumber", "pharmacist_registration_number"],
    ["pharmacistQualification", "pharmacist_qualification"],
    ["pharmacistPhotoUrl", "pharmacist_photo_url"],
    ["isPublished", "is_published"],
    ["design", "design"],
  ];

  for (const [key, column] of map) {
    if (patch[key] !== undefined) row[column] = patch[key];
  }

  if (patch.licenceValidUntil !== undefined) {
    row.licence_valid_until = patch.licenceValidUntil || null;
  }

  return row;
}

export async function updateSupabaseProfile(
  supabase: SupabaseClient,
  pharmacyId: string,
  patch: Partial<Pharmacy>,
) {
  const { error } = await supabase
    .from("pharmacies")
    .update(profilePatchToRow(patch))
    .eq("id", pharmacyId);

  if (error) throw new Error(error.message);
}

function medicineFieldsToRow(input: MedicineInput) {
  return {
    name: input.name.trim(),
    generic_name: input.genericName.trim(),
    manufacturer: input.manufacturer.trim(),
    pack_size: input.packSize.trim(),
    category: input.category,
    status: input.status,
    quantity: input.quantity,
    prescription_required: input.prescriptionRequired,
    purchase_price: input.purchasePrice,
    sale_price: input.salePrice,
  };
}

function medicineToRow(
  pharmacyId: string,
  input: MedicineInput,
  sortOrder: number,
) {
  return {
    pharmacy_id: pharmacyId,
    ...medicineFieldsToRow(input),
    sort_order: sortOrder,
  };
}

export async function getNextMedicineSortOrder(
  supabase: SupabaseClient,
  pharmacyId: string,
) {
  const { data, error } = await supabase
    .from("medicines")
    .select("sort_order")
    .eq("pharmacy_id", pharmacyId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  const current = (data as { sort_order?: number } | null)?.sort_order ?? 0;
  return current + 1;
}

export async function insertSupabaseMedicine(
  supabase: SupabaseClient,
  pharmacyId: string,
  input: MedicineInput,
  sortOrder: number,
) {
  const { error } = await supabase
    .from("medicines")
    .insert(medicineToRow(pharmacyId, input, sortOrder));

  if (error) throw new Error(error.message);
}

export async function updateSupabaseMedicine(
  supabase: SupabaseClient,
  pharmacyId: string,
  medicineId: string,
  input: MedicineInput,
) {
  const { error } = await supabase
    .from("medicines")
    .update(medicineFieldsToRow(input))
    .eq("id", medicineId)
    .eq("pharmacy_id", pharmacyId);

  if (error) throw new Error(error.message);
}

export async function deleteSupabaseMedicine(
  supabase: SupabaseClient,
  pharmacyId: string,
  medicineId: string,
) {
  const { error } = await supabase
    .from("medicines")
    .delete()
    .eq("id", medicineId)
    .eq("pharmacy_id", pharmacyId);

  if (error) throw new Error(error.message);
}

/** Updates and adds every row of a stock file, or none of them. */
export async function saveSupabaseStock(
  supabase: SupabaseClient,
  pharmacyId: string,
  rows: StockRow[],
  firstSortOrder: number,
) {
  const { error } = await supabase.rpc("save_stock", {
    p_pharmacy_id: pharmacyId,
    p_rows: rows.map((row, index) => ({
      ...medicineFieldsToRow(row),
      id: row.id ?? null,
      sort_order: firstSortOrder + index,
    })),
  });
  if (error) throw new Error(error.message);
}

export async function uploadSupabaseImage(
  supabase: SupabaseClient,
  ownerId: string,
  kind: "pharmacist" | "logo",
  blob: Blob,
) {
  const extension = blob.type === "image/png" ? "png" : "jpg";
  const path = `${ownerId}/${kind}-${Date.now()}.${extension}`;
  const { error } = await supabase.storage
    .from("pharmacy-media")
    .upload(path, blob, { contentType: blob.type, upsert: true });

  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from("pharmacy-media").getPublicUrl(path);
  return data.publicUrl;
}
