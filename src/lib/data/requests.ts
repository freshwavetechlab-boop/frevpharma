import { STORAGE_KEYS } from "../constants";
import { DEFAULT_DESIGN, parseDesign } from "../design";
import { createBlankPharmacy } from "../seed";
import { getSupabaseClient } from "../supabase/client";
import type { DesignLead, SiteRequest, SiteRequestInput } from "../types";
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

function patchLocal(
  id: string,
  patch: Partial<SiteRequest> & { paymentProof?: string },
) {
  writeLocalList(
    STORAGE_KEYS.requests,
    readLocal().map((item) => (item.id === id ? { ...item, ...patch } : item)),
  );
}

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

/**
 * "Make it yours": keeps the address and emails the owner their login, or adds
 * the site straight away to the login they are using. Throws when the address is
 * taken, or the email already has a website and isn't logged in.
 */
export async function registerSite(input: SiteRequestInput, signedIn = false) {
  const email = input.email.toLowerCase();
  const client = getSupabaseClient();
  if (!client) {
    const open = readLocal().filter((request) => request.status !== "declined");
    if (input.slug === "demo" || open.some((request) => request.slug === input.slug)) {
      throw new Error("That website address is already taken. Please choose another.");
    }
    if (open.some((request) => request.email === email)) {
      throw new Error("This email already has a website. Log in to add another one.");
    }
    // ponytail: demo mode holds one site, so registering replaces the last one.
    const site = {
      ...createBlankPharmacy(input.slug, input.pharmacyName),
      addressLine1: input.address,
      city: input.city,
      state: input.state,
      pincode: input.pincode,
      phone: input.phone,
      design: input.design,
    };
    writeLocalPharmacy(site);
    writeLocalList<SiteRequest>(STORAGE_KEYS.requests, [
      {
        ...input,
        email,
        id: makeId(),
        paymentRef: "",
        paymentAmount: null,
        status: "registered",
        paidUntil: "",
        createdAt: new Date().toISOString(),
        site: { id: site.id, isPublished: false, paused: false },
      },
      ...readLocal(),
    ]);
    return;
  }

  const { error } = await client.rpc("register_site", {
    p_slug: input.slug,
    p_pharmacy_name: input.pharmacyName,
    p_city: input.city,
    p_state: input.state,
    p_pincode: input.pincode,
    p_address: input.address,
    p_owner_name: input.ownerName,
    p_phone: input.phone,
    p_email: email,
    p_design: input.design,
    p_accept_terms: true,
  });
  check(error);
  if (!signedIn) await sendLogin({ email });
}

/**
 * Emails the team about a payment, or the owner that their site is live. Not
 * waited for: the change is already saved, and a failed email stays due.
 */
function sendAlerts(client: NonNullable<ReturnType<typeof getSupabaseClient>>) {
  void client.functions.invoke("send-alerts");
}

/** The owner has paid: sends the payment to the team to check. */
export async function requestActivation(
  pharmacyId: string,
  paymentRef: string,
  paymentProof: string,
  paymentAmount: number | null,
) {
  const client = getSupabaseClient();
  if (!client) {
    const own = readLocalPharmacy();
    const request = readLocal().find((item) => item.site?.id === own.id);
    if (!request) throw new Error("Something went wrong. Please try again.");
    patchLocal(request.id, {
      status: "pending",
      paymentRef,
      paymentProof,
      paymentAmount,
    });
    writeLocalPharmacy({ ...own, activation: "pending" });
    return;
  }
  const { error } = await client.rpc("request_activation", {
    p_pharmacy_id: pharmacyId,
    p_payment_ref: paymentRef,
    p_payment_proof: paymentProof,
    p_payment_amount: paymentAmount,
  });
  check(error);
  sendAlerts(client);
}

/** Someone pressed Preview. One entry per mobile number, newest details kept. */
export async function saveLead({ phone, email, name, city, state, pincode }: Omit<DesignLead, "updatedAt">) {
  const client = getSupabaseClient();
  if (!client) {
    writeLocalList<DesignLead>(STORAGE_KEYS.leads, [
      { phone, email, name, city, state, pincode, updatedAt: new Date().toISOString() },
      ...readLocalList<DesignLead>(STORAGE_KEYS.leads).filter((lead) => lead.phone !== phone),
    ]);
    return;
  }
  // A visitor can always see their preview, so a failure is only logged.
  const { error } = await client.rpc("save_design_lead", {
    p_phone: phone,
    p_email: email,
    p_pharmacy_name: name,
    p_city: city,
    p_state: state,
    p_pincode: pincode,
  });
  if (error) console.error("Preview details not saved:", error.message);
}

// ponytail: the newest 500; add paging if the team ever needs older ones.
export async function listLeads(): Promise<DesignLead[]> {
  const client = getSupabaseClient();
  if (!client) return readLocalList<DesignLead>(STORAGE_KEYS.leads);
  const { data, error } = await client
    .from("design_leads")
    .select("phone, email, name:pharmacy_name, city, state, pincode, updatedAt:updated_at")
    .order("updated_at", { ascending: false })
    .limit(500);
  check(error);
  return data ?? [];
}

export async function deleteLead(phone: string) {
  const client = getSupabaseClient();
  if (!client) {
    writeLocalList(
      STORAGE_KEYS.leads,
      readLocalList<DesignLead>(STORAGE_KEYS.leads).filter((lead) => lead.phone !== phone),
    );
    return;
  }
  const { error } = await client.from("design_leads").delete().eq("phone", phone);
  check(error);
}

/** Loaded one at a time, because a design can carry a logo. */
export async function getRequestDesign(request: SiteRequest) {
  const client = getSupabaseClient();
  if (!client) return request.design;
  const { data, error } = await client
    .from("site_requests")
    .select("design")
    .eq("id", request.id)
    .single();
  check(error);
  return parseDesign(data?.design);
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
  payment_ref: string;
  payment_amount: number | null;
  status: SiteRequest["status"];
  paid_until: string | null;
  created_at: string;
  pharmacies: {
    id: string;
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

  // Supabase returns at most 1,000 rows a time.
  const rows: RequestRow[] = [];
  for (;;) {
    const { data, error } = await client
      .from("site_requests")
      .select(
        "id, slug, pharmacy_name, city, state, pincode, address, owner_name, phone, email, payment_ref, payment_amount, status, paid_until, created_at, pharmacies(id, is_published, paused)",
      )
      .order("created_at", { ascending: false })
      .order("id")
      .range(rows.length, rows.length + 999);
    check(error);
    const page = (data ?? []) as unknown as RequestRow[];
    rows.push(...page);
    if (page.length < 1000) break;
  }

  return rows.map((row) => ({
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
    // Fetched by getRequestDesign() when the team opens it.
    design: DEFAULT_DESIGN,
    paymentRef: row.payment_ref,
    paymentAmount: row.payment_amount,
    status: row.status,
    paidUntil: row.paid_until ?? "",
    createdAt: row.created_at,
    site: row.pharmacies
      ? {
          id: row.pharmacies.id,
          isPublished: row.pharmacies.is_published,
          paused: row.pharmacies.paused,
        }
      : null,
  }));
}

/** Confirms the payment, which makes the website public. */
export async function approveRequest(request: SiteRequest) {
  const client = getSupabaseClient();
  if (!client) return settleLocal(request, "approved");
  const { error } = await client.rpc("approve_site_request", { p_id: request.id });
  check(error);
  sendAlerts(client);
}

/** The payment isn't there. The owner can send it again. */
export async function declineRequest(request: SiteRequest) {
  const client = getSupabaseClient();
  if (!client) return settleLocal(request, "declined");
  const { error } = await client
    .from("site_requests")
    .update({ status: "declined" })
    .eq("id", request.id)
    .eq("status", "pending");
  check(error);
}

function settleLocal(request: SiteRequest, status: "approved" | "declined") {
  patchLocal(request.id, { status });
  const own = readLocalPharmacy();
  if (own.id === request.site?.id) {
    writeLocalPharmacy({
      ...own,
      activation: status,
      isPublished: status === "approved",
    });
  }
}

/**
 * Emails a link to choose a password. By email for someone who just registered,
 * by id for the team.
 */
export async function sendLogin(target: { email: string } | { id: string }) {
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client.functions.invoke("invite-owner", { body: target });
  if (error) {
    throw new Error("The login email could not be sent. Please try again in 5 minutes.");
  }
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
