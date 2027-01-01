"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Eye, Mail, RefreshCw } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { LoginScreen } from "@/components/admin/login-screen";
import { DesignPreview } from "@/components/design/design-preview";
import { useApp } from "@/components/providers/app-provider";
import { useToast } from "@/components/providers/toast-provider";
import { LanguageToggle } from "@/components/public/language-toggle";
import { BackLink, Logo } from "@/components/ui/brand";
import { FullPageLoader } from "@/components/ui/loader";
import { Modal } from "@/components/ui/modal";
import {
  primaryButton,
  secondaryButton,
  textInput,
} from "@/components/ui/styles";
import {
  approveRequest,
  declineRequest,
  deleteLead,
  getPaymentProof,
  getRequestDesign,
  isTeamMember,
  listLeads,
  listRequests,
  sendLogin,
  setPaidUntil,
  setSitePaused,
} from "@/lib/data/requests";
import { todayInIndia } from "@/lib/dates";
import { createPreviewPharmacy } from "@/lib/seed";
import type { DesignLead, SiteRequest } from "@/lib/types";
import { cn, formatDateTime } from "@/lib/utils";

function siteState(request: SiteRequest) {
  const { site, status } = request;
  if (!site) return { label: "Not logged in yet", tone: "bg-brand-50 text-brand-700" };
  if (status === "declined") {
    return { label: "Payment declined", tone: "bg-rose-50 text-rose-700" };
  }
  if (status !== "approved") {
    return { label: "Not paid yet", tone: "bg-amber-50 text-amber-800" };
  }
  if (site.paused) return { label: "Paused", tone: "bg-rose-50 text-rose-700" };
  if (site.isPublished) {
    return { label: "Live", tone: "bg-emerald-50 text-emerald-800" };
  }
  return { label: "Hidden", tone: "bg-amber-50 text-amber-800" };
}

export function TeamScreen() {
  const { t, locale } = useLanguage();
  const { mode, ready, user, signOut } = useApp();
  const { toast } = useToast();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [requests, setRequests] = useState<SiteRequest[]>([]);
  const [leads, setLeads] = useState<DesignLead[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<SiteRequest | null>(null);
  const [search, setSearch] = useState("");
  const [proof, setProof] = useState<{ name: string; url: string } | null>(null);

  const isDemo = mode === "demo";
  const userId = user?.id;

  const load = useCallback(async () => {
    try {
      const member = await isTeamMember();
      const [list, leadList] = member
        ? await Promise.all([listRequests(), listLeads()])
        : [[], []];
      setRequests(list);
      setLeads(leadList);
      setAllowed(member);
      setError(null);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "Please try again.",
      );
    }
  }, []);

  useEffect(() => {
    if (!ready || (!isDemo && !userId)) return;
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [isDemo, load, ready, userId]);

  const run = async (success: string, action: () => Promise<void> | void) => {
    setBusy(true);
    try {
      await action();
      await load();
      toast({ title: success, variant: "success" });
      return true;
    } catch (actionError) {
      toast({
        title: "That didn't work",
        description:
          actionError instanceof Error
            ? actionError.message
            : "Please try again.",
        variant: "error",
      });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const emailLogin = (request: SiteRequest) =>
    run("Login link emailed to the owner", () => sendLogin({ id: request.id }));

  const openDesign = async (request: SiteRequest) => {
    try {
      setPreview({ ...request, design: await getRequestDesign(request) });
    } catch (designError) {
      toast({
        title: "Couldn't open the design",
        description:
          designError instanceof Error ? designError.message : "Please try again.",
        variant: "error",
      });
    }
  };

  const openProof = async (request: SiteRequest) => {
    try {
      const url = await getPaymentProof(request.id);
      if (url) setProof({ name: request.pharmacyName, url });
      else toast({ title: "No payment screenshot was sent", variant: "error" });
    } catch (proofError) {
      toast({
        title: "Couldn't open the screenshot",
        description:
          proofError instanceof Error ? proofError.message : "Please try again.",
        variant: "error",
      });
    }
  };

  if (!ready) return <FullPageLoader label={t("Checking your session…")} />;
  if (!isDemo && !user) return <LoginScreen next="/team" />;
  // Owners don't learn that this page exists. The database refuses them anyway.
  if (allowed === false) notFound();
  if (allowed === null && !error) return <FullPageLoader label={t("Loading requests…")} />;

  const needle = search.trim().toLowerCase();
  const found = requests.filter((item) =>
    [item.pharmacyName, item.ownerName, item.phone, item.email, item.slug, item.city, item.paymentRef]
      .join(" ")
      .toLowerCase()
      .includes(needle),
  );
  const pending = found.filter((item) => item.status === "pending");
  const customers = found.filter((item) => item.status === "approved");
  const unpaid = found.filter(
    (item) =>
      item.status === "registered" || (item.status === "declined" && item.site),
  );
  const declined = found.filter((item) => item.status === "declined" && !item.site);
  // Once someone registers, they are in the lists above instead.
  const registered = new Set(requests.map((item) => item.phone));
  const enquiries = leads.filter(
    (lead) =>
      !registered.has(lead.phone) &&
      [lead.name, lead.phone, lead.email, lead.city, lead.pincode]
        .join(" ")
        .toLowerCase()
        .includes(needle),
  );

  return (
    <div className="min-h-dvh bg-paper-50">
      <header className="border-b border-brand-950/10 bg-white">
        <div className="container-page flex min-h-18 flex-wrap items-center justify-between gap-3 py-3">
          <Logo />
          <div className="flex items-center gap-2.5">
            <LanguageToggle />
            <button
              type="button"
              onClick={() => void load()}
              className={secondaryButton}
            >
              <RefreshCw className="size-4" />
              <span className="hidden sm:inline">{t("Refresh")}</span>
            </button>
            {isDemo ? null : (
              <button
                type="button"
                onClick={() => {
                  // Nothing may be left on screen for the next login.
                  setAllowed(null);
                  setRequests([]);
                  setLeads([]);
                  void signOut();
                }}
                className={secondaryButton}
              >
                {t("Sign out")}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="container-page py-8 pb-16">
        <div className="mb-5">
          <BackLink href="/admin">{t("Back to my dashboard")}</BackLink>
        </div>
        <h1 className="text-[2rem] font-extrabold leading-none tracking-[-0.04em] text-brand-950">
          {t("Team")}
        </h1>

        {isDemo ? (
          <p className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-[13px] font-semibold leading-5 text-amber-900">
            {t("Demo mode: requests come from this browser only and this page is open to anyone. It needs a team login once Supabase is connected.")}
          </p>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="mt-6 rounded-lg bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700"
          >
            {t("Couldn't load requests.")} {t(error)}
          </p>
        ) : null}

        {allowed ? (
          <>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("Search name, phone, email or address")}
              aria-label={t("Search name, phone, email or address")}
              className={`${textInput} mt-6 max-w-md`}
            />
            <h2 className="mt-9 text-lg font-extrabold text-brand-950">
              {t("Payments to check")} ({pending.length})
            </h2>
            {pending.length === 0 ? (
              <p className="mt-2 text-sm text-brand-950/65">
                {needle ? t("No requests match your search.") : t("Nothing to check right now.")}
              </p>
            ) : (
              <ul className="mt-4 grid gap-4 lg:grid-cols-2">
                {pending.map((request) => (
                  <PendingCard
                    key={request.id}
                    request={request}
                    busy={busy}
                    onPreview={() => void openDesign(request)}
                    onProof={() => void openProof(request)}
                    onApprove={() =>
                      void run("Approved. The website is live.", () =>
                        approveRequest(request),
                      )
                    }
                    onDecline={() => {
                      if (window.confirm(t("Decline {name}?", { name: request.pharmacyName }))) {
                        void run("Request declined", () =>
                          declineRequest(request),
                        );
                      }
                    }}
                  />
                ))}
              </ul>
            )}

            <h2 className="mt-12 text-lg font-extrabold text-brand-950">
              {t("Customers")} ({customers.length})
            </h2>
            <ul className="mt-4 divide-y divide-brand-950/10 rounded-3xl border border-brand-950/10 bg-white empty:hidden">
              {customers.map((request) => (
                <CustomerRow
                  key={request.id}
                  request={request}
                  busy={busy}
                  isDemo={isDemo}
                  onEmail={() => void emailLogin(request)}
                  onPaidUntil={(date) =>
                    void run("Payment date saved", () =>
                      setPaidUntil(request.id, date),
                    )
                  }
                  onPause={(paused) => {
                    const { site } = request;
                    if (!site) return;
                    if (
                      paused &&
                      !window.confirm(
                        t("Pause {name}? Visitors won't see it until you resume it.", { name: request.pharmacyName }),
                      )
                    ) {
                      return;
                    }
                    void run(paused ? "Site paused" : "Site resumed", () =>
                      setSitePaused(site.id, paused),
                    );
                  }}
                />
              ))}
            </ul>

            <h2 className="mt-12 text-lg font-extrabold text-brand-950">
              {t("Registered, not active yet")} ({unpaid.length})
            </h2>
            <ul className="mt-4 divide-y divide-brand-950/10 rounded-3xl border border-brand-950/10 bg-white empty:hidden">
              {unpaid.map((request) => (
                <CustomerRow
                  key={request.id}
                  request={request}
                  busy={busy}
                  isDemo={isDemo}
                  onEmail={() => void emailLogin(request)}
                />
              ))}
            </ul>

            <h2 className="mt-12 text-lg font-extrabold text-brand-950">
              {t("Previewed a design")} ({enquiries.length})
            </h2>
            <p className="mt-1 text-sm text-brand-950/65">
              {t("They tried the designer but have not registered yet.")}
            </p>
            <ul className="mt-4 divide-y divide-brand-950/10 rounded-3xl border border-brand-950/10 bg-white empty:hidden">
              {enquiries.map((lead) => (
                <li key={lead.phone} className="flex flex-wrap items-center justify-between gap-3 p-5">
                  <div className="min-w-0">
                    <h3 className="break-words text-[15px] font-extrabold text-brand-950">
                      {lead.name || t("No pharmacy name given")}
                    </h3>
                    <p className="mt-1 break-words text-[13px] leading-5 text-brand-950/65">
                      <a
                        href={`tel:+91${lead.phone}`}
                        className="font-bold text-brand-600 underline underline-offset-2"
                      >
                        {lead.phone}
                      </a>
                      {[lead.email, lead.city, lead.state, lead.pincode, formatDateTime(lead.updatedAt, locale)]
                        .filter(Boolean)
                        .map((text) => ` · ${text}`)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm(t("Delete the details of {name}?", { name: lead.name || lead.phone }))) {
                        void run("Details deleted", () => deleteLead(lead.phone));
                      }
                    }}
                    className={secondaryButton}
                  >
                    {t("Delete")}
                  </button>
                </li>
              ))}
            </ul>

            {declined.length > 0 ? (
              <details className="mt-10 text-sm text-brand-950/70">
                <summary className="cursor-pointer font-extrabold text-brand-950">
                  {t("Declined")} ({declined.length})
                </summary>
                <ul className="mt-3 space-y-1.5">
                  {declined.map((request) => (
                    <li key={request.id}>
                      {request.pharmacyName}, {request.ownerName},{" "}
                      {request.phone}
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </>
        ) : null}
      </main>

      <Modal
        open={preview !== null}
        onClose={() => setPreview(null)}
        title={preview?.pharmacyName ?? ""}
        description={t("Their design, with sample stock and licence details.")}
        size="xl"
      >
        {preview ? (
          <DesignPreview
            className="h-[65dvh]"
            pharmacy={createPreviewPharmacy(
              preview.pharmacyName,
              preview,
              preview.slug,
              preview.design,
            )}
          />
        ) : null}
      </Modal>

      <Modal
        open={proof !== null}
        onClose={() => setProof(null)}
        title={t("Payment from {name}", { name: proof?.name ?? "" })}
        description={t("Check that the money reached your account. A screenshot alone can be faked.")}
      >
        {proof ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={proof.url}
            alt={t("Payment screenshot from {name}", { name: proof.name })}
            className="mx-auto max-h-[65dvh] object-contain"
          />
        ) : null}
      </Modal>
    </div>
  );
}

function PendingCard({
  request,
  busy,
  onPreview,
  onProof,
  onApprove,
  onDecline,
}: {
  request: SiteRequest;
  busy: boolean;
  onPreview: () => void;
  onProof: () => void;
  onApprove: () => void;
  onDecline: () => void;
}) {
  const { t, locale } = useLanguage();

  return (
    <li className="rounded-3xl border border-brand-950/10 bg-white p-5 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words text-base font-extrabold text-brand-950">
            {request.pharmacyName}
          </h3>
          <p className="mt-0.5 text-[13px] text-brand-950/65">
            {[
              request.address,
              request.city,
              request.state,
              request.pincode,
              formatDateTime(request.createdAt, locale),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <button type="button" onClick={onPreview} className={secondaryButton}>
          <Eye className="size-4" />
          {t("Design")}
        </button>
      </div>

      <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[13px] leading-5">
        <dt className="text-brand-950/60">{t("Owner")}</dt>
        <dd className="break-words font-bold text-brand-950">{request.ownerName}</dd>
        <dt className="text-brand-950/60">{t("Phone number")}</dt>
        <dd>
          <a
            href={`tel:+91${request.phone}`}
            className="font-bold text-brand-600 underline underline-offset-2"
          >
            {request.phone}
          </a>
        </dd>
        <dt className="text-brand-950/60">{t("Email")}</dt>
        <dd className="break-all font-bold text-brand-950">{request.email}</dd>
        <dt className="text-brand-950/60">{t("Website address")}</dt>
        <dd className="break-all font-bold text-brand-950">/{request.slug}</dd>
        <dt className="text-brand-950/60">{t("Payment")}</dt>
        <dd>
          <button
            type="button"
            onClick={onProof}
            className="font-bold text-brand-600 underline underline-offset-2"
          >
            {t("View screenshot")}
          </button>
        </dd>
        <dt className="text-brand-950/60">{t("Amount (₹)")}</dt>
        <dd className="font-bold text-brand-950">
          {request.paymentAmount?.toLocaleString("en-IN") ?? t("Not given")}
        </dd>
        <dt className="text-brand-950/60">{t("Payment ID")}</dt>
        <dd
          className={cn(
            "break-all font-bold",
            request.paymentRef ? "text-brand-950" : "text-amber-800",
          )}
        >
          {request.paymentRef || t("Not given")}
        </dd>
      </dl>

      <div className="mt-4 flex gap-2.5">
        <button
          type="button"
          disabled={busy}
          onClick={onApprove}
          className={`${primaryButton} flex-1`}
        >
          {t("Approve")}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onDecline}
          className={secondaryButton}
        >
          {t("Decline")}
        </button>
      </div>
    </li>
  );
}

function CustomerRow({
  request,
  busy,
  isDemo,
  onEmail,
  onPaidUntil,
  onPause,
}: {
  request: SiteRequest;
  busy: boolean;
  isDemo: boolean;
  onEmail: () => void;
  /** Left out until the website is active. */
  onPaidUntil?: (date: string) => void;
  onPause?: (paused: boolean) => void;
}) {
  const { t } = useLanguage();
  const state = siteState(request);
  const overdue = request.paidUntil !== "" && request.paidUntil < todayInIndia();
  const paused = request.site?.paused ?? false;

  return (
    <li className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="break-words text-[15px] font-extrabold text-brand-950">
            {request.pharmacyName}
          </h3>
          <span
            className={cn(
              "rounded px-2 py-0.5 text-[11px] font-extrabold",
              state.tone,
            )}
          >
            {t(state.label)}
          </span>
        </div>
        <p className="mt-1 break-all text-[13px] leading-5 text-brand-950/65">
          {request.ownerName} · {request.phone} · {request.email}
        </p>
        {onPause ? (
          <a
            href={`/${request.slug}`}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-extrabold text-brand-600 underline underline-offset-2"
          >
            /{request.slug}
            <ExternalLink className="size-3.5" />
          </a>
        ) : (
          <p className="mt-1 text-[13px] font-extrabold text-brand-950/65">/{request.slug}</p>
        )}
      </div>
      {onPaidUntil ? <label className="text-xs font-extrabold text-brand-900">
        <span className={overdue ? "text-rose-700" : undefined}>
          {overdue ? t("Payment overdue") : t("Paid until")}
        </span>
        <input
          type="date"
          value={request.paidUntil}
          disabled={busy}
          onChange={(event) => onPaidUntil(event.target.value)}
          className={`${textInput} mt-1.5`}
        />
      </label> : null}
      <div className="flex flex-wrap gap-2.5">
        {isDemo ? (
          <Link href="/signup" className={secondaryButton}>
            {t("Create owner login")}
          </Link>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={onEmail}
            className={secondaryButton}
          >
            <Mail className="size-4" />
            {t("Email login link")}
          </button>
        )}
        {onPause ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => onPause(!paused)}
            className={secondaryButton}
          >
            {paused ? t("Resume") : t("Pause")}
          </button>
        ) : null}
      </div>
    </li>
  );
}
