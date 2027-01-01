"use client";

import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Eye, MessageCircle, RefreshCw } from "lucide-react";
import { LoginScreen } from "@/components/admin/login-screen";
import { DesignPreview } from "@/components/design/design-preview";
import { useApp } from "@/components/providers/app-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Logo } from "@/components/ui/brand";
import { FullPageLoader } from "@/components/ui/loader";
import { Modal } from "@/components/ui/modal";
import {
  fieldLabel,
  primaryButton,
  secondaryButton,
  textInput,
} from "@/components/ui/styles";
import {
  approveRequest,
  declineRequest,
  getPaymentProof,
  isTeamMember,
  listRequests,
  setPaidUntil,
  setSitePaused,
} from "@/lib/data/requests";
import { todayInIndia } from "@/lib/dates";
import { getSlugError } from "@/lib/design";
import { createPreviewPharmacy } from "@/lib/seed";
import type { SiteRequest } from "@/lib/types";
import { cn, formatDateTime, getPharmacyUrl, getSiteOrigin } from "@/lib/utils";

function siteState(request: SiteRequest) {
  const { site } = request;
  if (!site) return { label: "Declined", tone: "bg-paper-200 text-brand-950" };
  if (site.paused) return { label: "Paused", tone: "bg-rose-50 text-rose-700" };
  if (site.isPublished) {
    return { label: "Live", tone: "bg-emerald-50 text-emerald-800" };
  }
  return site.claimed
    ? { label: "Not published yet", tone: "bg-amber-50 text-amber-800" }
    : { label: "Waiting for owner", tone: "bg-brand-50 text-brand-700" };
}

function inviteLink(request: SiteRequest) {
  const text = [
    `Hello ${request.ownerName}, your website for ${request.pharmacyName} is ready.`,
    `Create your login here with ${request.email}: ${getSiteOrigin()}/signup`,
    `Your address: ${getPharmacyUrl(request.slug)}`,
  ].join("\n");
  return `https://wa.me/91${request.phone}?text=${encodeURIComponent(text)}`;
}

export function TeamScreen() {
  const { mode, ready, user, signOut } = useApp();
  const { toast } = useToast();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [requests, setRequests] = useState<SiteRequest[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<SiteRequest | null>(null);
  const [proof, setProof] = useState<{ name: string; url: string } | null>(null);

  const isDemo = mode === "demo";
  const userId = user?.id;

  const load = useCallback(async () => {
    try {
      const member = await isTeamMember();
      const list = member ? await listRequests() : [];
      setRequests(list);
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
    } catch (actionError) {
      toast({
        title: "That didn't work",
        description:
          actionError instanceof Error
            ? actionError.message
            : "Please try again.",
        variant: "error",
      });
    } finally {
      setBusy(false);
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

  if (!ready) return <FullPageLoader label="Checking your session…" />;
  if (!isDemo && !user) return <LoginScreen next="/team" />;
  if (allowed === null && !error) return <FullPageLoader label="Loading requests…" />;

  const pending = requests.filter((item) => item.status === "pending");
  const customers = requests.filter((item) => item.status === "approved");
  const declined = requests.filter((item) => item.status === "declined");

  return (
    <div className="min-h-dvh bg-paper-50">
      <header className="border-b border-brand-950/10 bg-white">
        <div className="container-page flex h-18 items-center justify-between gap-3">
          <Logo />
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => void load()}
              className={secondaryButton}
            >
              <RefreshCw className="size-4" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            {isDemo ? null : (
              <button
                type="button"
                onClick={() => void signOut()}
                className={secondaryButton}
              >
                Sign out
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="container-page py-8 pb-16">
        <h1 className="text-[2rem] font-extrabold leading-none tracking-[-0.04em] text-brand-950">
          Team
        </h1>

        {isDemo ? (
          <p className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-[13px] font-semibold leading-5 text-amber-900">
            Demo mode: requests come from this browser only and this page is
            open to anyone. It needs a team login once Supabase is connected.
            Approving a site replaces the previous one.
          </p>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="mt-6 rounded-lg bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700"
          >
            Couldn&apos;t load requests. {error}
          </p>
        ) : null}

        {allowed === false ? (
          <p className="mt-6 text-sm leading-6 text-brand-950/70">
            {user?.email} isn&apos;t a team account.
          </p>
        ) : null}

        {allowed ? (
          <>
            <h2 className="mt-9 text-lg font-extrabold text-brand-950">
              New requests ({pending.length})
            </h2>
            {pending.length === 0 ? (
              <p className="mt-2 text-sm text-brand-950/65">
                Nothing to check right now.
              </p>
            ) : (
              <ul className="mt-4 grid gap-4 lg:grid-cols-2">
                {pending.map((request) => (
                  <PendingCard
                    key={request.id}
                    request={request}
                    busy={busy}
                    onPreview={() => setPreview(request)}
                    onProof={() => void openProof(request)}
                    onApprove={(slug) =>
                      void run("Approved. Now send the owner their link.", () =>
                        approveRequest(request, slug),
                      )
                    }
                    onDecline={() => {
                      if (window.confirm(`Decline ${request.pharmacyName}?`)) {
                        void run("Request declined", () =>
                          declineRequest(request.id),
                        );
                      }
                    }}
                  />
                ))}
              </ul>
            )}

            <h2 className="mt-12 text-lg font-extrabold text-brand-950">
              Customers ({customers.length})
            </h2>
            <ul className="mt-4 divide-y divide-brand-950/10 rounded-3xl border border-brand-950/10 bg-white empty:hidden">
              {customers.map((request) => (
                <CustomerRow
                  key={request.id}
                  request={request}
                  busy={busy}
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
                        `Pause ${request.pharmacyName}? Visitors won't see it until you resume it.`,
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

            {declined.length > 0 ? (
              <details className="mt-10 text-sm text-brand-950/70">
                <summary className="cursor-pointer font-extrabold text-brand-950">
                  Declined ({declined.length})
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
        description="Their design, with sample stock and licence details."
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
        title={`Payment from ${proof?.name ?? ""}`}
        description="Check that the money reached your account. A screenshot alone can be faked."
      >
        {proof ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={proof.url}
            alt={`Payment screenshot from ${proof.name}`}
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
  onApprove: (slug: string) => void;
  onDecline: () => void;
}) {
  const [slug, setSlug] = useState(request.slug);
  const slugError = getSlugError(slug);
  const fieldId = `slug-${request.id}`;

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
              formatDateTime(request.createdAt),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <button type="button" onClick={onPreview} className={secondaryButton}>
          <Eye className="size-4" />
          Design
        </button>
      </div>

      <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[13px] leading-5">
        <dt className="text-brand-950/60">Owner</dt>
        <dd className="break-words font-bold text-brand-950">{request.ownerName}</dd>
        <dt className="text-brand-950/60">WhatsApp</dt>
        <dd>
          <a
            href={`https://wa.me/91${request.phone}`}
            target="_blank"
            rel="noreferrer"
            className="font-bold text-brand-600 underline underline-offset-2"
          >
            {request.phone}
          </a>
        </dd>
        <dt className="text-brand-950/60">Email</dt>
        <dd className="break-all font-bold text-brand-950">{request.email}</dd>
        <dt className="text-brand-950/60">Payment</dt>
        <dd>
          <button
            type="button"
            onClick={onProof}
            className="font-bold text-brand-600 underline underline-offset-2"
          >
            View screenshot
          </button>
        </dd>
        <dt className="text-brand-950/60">Payment ID</dt>
        <dd
          className={cn(
            "break-all font-bold",
            request.paymentRef ? "text-brand-950" : "text-amber-800",
          )}
        >
          {request.paymentRef || "Not given"}
        </dd>
      </dl>

      <label htmlFor={fieldId} className={`${fieldLabel} mt-4`}>
        Website address
      </label>
      <input
        id={fieldId}
        value={slug}
        onChange={(event) => setSlug(event.target.value.toLowerCase())}
        maxLength={40}
        className={textInput}
      />
      {slugError ? (
        <p className="mt-1.5 text-xs font-semibold text-rose-700">{slugError}</p>
      ) : null}

      <div className="mt-4 flex gap-2.5">
        <button
          type="button"
          disabled={busy || slugError !== null}
          onClick={() => onApprove(slug)}
          className={`${primaryButton} flex-1`}
        >
          Approve
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onDecline}
          className={secondaryButton}
        >
          Decline
        </button>
      </div>
    </li>
  );
}

function CustomerRow({
  request,
  busy,
  onPaidUntil,
  onPause,
}: {
  request: SiteRequest;
  busy: boolean;
  onPaidUntil: (date: string) => void;
  onPause: (paused: boolean) => void;
}) {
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
            {state.label}
          </span>
        </div>
        <p className="mt-1 break-all text-[13px] leading-5 text-brand-950/65">
          {request.ownerName} · {request.phone} · {request.email}
        </p>
        <a
          href={`/${request.slug}`}
          target="_blank"
          rel="noreferrer"
          className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-extrabold text-brand-600 underline underline-offset-2"
        >
          /{request.slug}
          <ExternalLink className="size-3.5" />
        </a>
      </div>
      <label className="text-xs font-extrabold text-brand-900">
        <span className={overdue ? "text-rose-700" : undefined}>
          {overdue ? "Payment overdue" : "Paid until"}
        </span>
        <input
          type="date"
          value={request.paidUntil}
          disabled={busy}
          onChange={(event) => onPaidUntil(event.target.value)}
          className={`${textInput} mt-1.5`}
        />
      </label>
      <div className="flex flex-wrap gap-2.5">
        <a
          href={inviteLink(request)}
          target="_blank"
          rel="noreferrer"
          className={secondaryButton}
        >
          <MessageCircle className="size-4" />
          Send login link
        </a>
        <button
          type="button"
          disabled={busy}
          onClick={() => onPause(!paused)}
          className={secondaryButton}
        >
          {paused ? "Resume" : "Pause"}
        </button>
      </div>
    </li>
  );
}
