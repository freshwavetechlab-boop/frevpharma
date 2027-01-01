import { STORAGE_KEYS } from "../constants";
import { parseDesign } from "../design";
import { createBlankPharmacy } from "../seed";
import { getSupabaseClient } from "../supabase/client";
import type { SiteRequest, SiteRequestInput } from "../types";
import { makeId } from "../utils";
import {
  readLocalList,
  readLocalPharmacy,
  writeLocalList,
  writeLocalPharmacy,
} from "./local";

// Every function works in both modes: with no Supabase client, requests live
// in this browser only.

// Requests saved by older versions have no state, PIN code or address.
const readLocal = () =>
  readLocalList<SiteRequest>(STORAGE_KEYS.requests).map((request) => ({
    ...request,
    state: request.state ?? "",
    pincode: request.pincode ?? "",
    address: request.address ?? "",
  }));

function patchLocal(id: string, patch: Partial<SiteRequest>) {
  writeLocalList(
    STORAGE_KEYS.requests,
    readLocal().map((item) => (item.id === id ? { ...item, ...patch } : item)),
  );
}

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export async function submitRequest(input: SiteRequestInput) {
  const client = getSupabaseClient();
  if (!client) {
    const request: SiteRequest = {
      ...input,
      email: input.email.toLowerCase(),
      id: makeId(),
      status: "pending",
      paidUntil: "",
      createdAt: new Date().toISOString(),
      site: null,
    };
    writeLocalList(STORAGE_KEYS.requests, [request, ...readLocal()]);
    return;
  }

  const { error } = await client.rpc("submit_site_request", {
    p_slug: input.slug,
    p_pharmacy_name: input.pharmacyName,
    p_city: input.city,
    p_state: input.state,
    p_pincode: input.pincode,
    p_address: input.address,
    p_owner_name: input.ownerName,
    p_phone: input.phone,
    p_email: input.email,
    p_design: input.design,
    p_payment_ref: input.paymentRef,
    p_payment_proof: input.paymentProof,
    p_accept_terms: true,
  });
  check(error);
}

/** Checked before someone pays; sending the request checks it again. */
export async function isSiteAddressFree(slug: string) {
  const client = getSupabaseClient();
  if (!client) return true;
  const { data, error } = await client.rpc("is_site_address_free", { p_slug: slug });
  check(error);
  return data === true;
}

/** Loaded one at a time, because screenshots are large. "" when there is none. */
export async function getPaymentProof(id: string) {
  const client = getSupabaseClient();
  if (!client) {
    return (
      readLocalList<{ id: string; paymentProof?: string }>(
        STORAGE_KEYS.requests,
      ).find((item) => item.id === id)?.paymentProof ?? ""
    );
  }
  const { data, error } = await client
    .from("site_requests")
    .select("payment_proof")
    .eq("id", id)
    .single();
  check(error);
  return String(data?.payment_proof ?? "");
}

/** The database checks this again on every team action. */
export async function isTeamMember() {
  const client = getSupabaseClient();
  if (!client) return true;
  const { data, error } = await client.rpc("is_platform_admin");
  check(error);
  return data === true;
}

interface RequestRow {
  id: string;
  slug: string;
  pharmacy_name: string;
  city: string;
  state: string;
  pincode: string;
  address: string;
  owner_name: string;
  phone: string;
  email: string;
  design: unknown;
  payment_ref: string;
  status: SiteRequest["status"];
  paid_until: string | null;
  created_at: string;
  pharmacies: {
    id: string;
    owner_id: string | null;
    is_published: boolean;
    paused: boolean;
  } | null;
}

export async function listRequests(): Promise<SiteRequest[]> {
  const client = getSupabaseClient();
  if (!client) {
    const own = readLocalPharmacy();
    return readLocal().map((request) =>
      request.site && request.slug === own.slug
        ? {
            ...request,
            site: {
              ...request.site,
              isPublished: own.isPublished,
              paused: own.paused,
            },
          }
        : request,
    );
  }

  // ponytail: newest 200 only; add paging when there are more customers.
  const { data, error } = await client
    .from("site_requests")
    .select(
      "id, slug, pharmacy_name, city, state, pincode, address, owner_name, phone, email, design, payment_ref, status, paid_until, created_at, pharmacies(id, owner_id, is_published, paused)",
    )
    .order("created_at", { ascending: false })
    .limit(200);
  check(error);

  return ((data ?? []) as unknown as RequestRow[]).map((row) => ({
    id: row.id,
    slug: row.slug,
    pharmacyName: row.pharmacy_name,
    city: row.city,
    state: row.state,
    pincode: row.pincode,
    address: row.address,
    ownerName: row.owner_name,
    phone: row.phone,
    email: row.email,
    design: parseDesign(row.design),
    paymentRef: row.payment_ref,
    status: row.status,
    paidUntil: row.paid_until ?? "",
    createdAt: row.created_at,
    site: row.pharmacies
      ? {
          id: row.pharmacies.id,
          claimed: row.pharmacies.owner_id !== null,
          isPublished: row.pharmacies.is_published,
          paused: row.pharmacies.paused,
        }
      : null,
  }));
}

export async function approveRequest(request: SiteRequest, slug: string) {
  const client = getSupabaseClient();
  if (!client) {
    // ponytail: demo mode holds one site, so approving replaces the last one.
    const site = {
      ...createBlankPharmacy(slug, request.pharmacyName),
      addressLine1: request.address,
      city: request.city,
      state: request.state,
      pincode: request.pincode,
      phone: request.phone,
      design: request.design,
    };
    writeLocalPharmacy(site);
    patchLocal(request.id, {
      slug,
      status: "approved",
      site: { id: site.id, claimed: false, isPublished: false, paused: false },
    });
    return;
  }

  const { error } = await client.rpc("approve_site_request", {
    p_id: request.id,
    p_slug: slug,
  });
  check(error);
}

export async function declineRequest(id: string) {
  const client = getSupabaseClient();
  if (!client) return patchLocal(id, { status: "declined" });
  const { error } = await client
    .from("site_requests")
    .update({ status: "declined" })
    .eq("id", id);
  check(error);
}

export async function setPaidUntil(id: string, paidUntil: string) {
  const client = getSupabaseClient();
  if (!client) return patchLocal(id, { paidUntil });
  const { error } = await client
    .from("site_requests")
    .update({ paid_until: paidUntil || null })
    .eq("id", id);
  check(error);
}

export async function setSitePaused(siteId: string, paused: boolean) {
  const client = getSupabaseClient();
  if (!client) {
    const own = readLocalPharmacy();
    if (own.id === siteId) writeLocalPharmacy({ ...own, paused });
    return;
  }
  const { error } = await client.rpc("set_site_paused", {
    p_pharmacy_id: siteId,
    p_paused: paused,
  });
  check(error);
}
