"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Spinner } from "@/components/ui/loader";
import { Modal } from "@/components/ui/modal";
import { useQrDataUrl } from "@/components/ui/qr-code";
import {
  fieldLabel,
  primaryButton,
  secondaryButton,
  textInput,
} from "@/components/ui/styles";
import { COMPANY } from "@/lib/constants";
import { submitRequest } from "@/lib/data/requests";
import { cleanPhone } from "@/lib/dates";
import { getSlugError, slugify } from "@/lib/design";
import { getContactError, type Draft } from "@/lib/draft";
import { getPayment } from "@/lib/payment";
import { getSiteOrigin } from "@/lib/utils";
import { ContactFields } from "./contact-fields";

/** "Make it yours": the request form, beside the payment QR once there is one. */
export function ClaimModal({
  open,
  onClose,
  draft,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  draft: Draft;
  onChange: (patch: Partial<Draft>) => void;
}) {
  const { name, city, state, pincode, design, ownerName, phone, email, address } =
    draft;
  const { mode } = useApp();
  const [customSlug, setCustomSlug] = useState<string | null>(null);
  const [paymentRef, setPaymentRef] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [host, setHost] = useState("");

  const slug = customSlug ?? slugify(name);
  const payment = getPayment(slug || "new website");
  const qr = useQrDataUrl(open && payment ? payment.link : "", { width: 480 });

  useEffect(() => {
    const timer = window.setTimeout(
      () => setHost(getSiteOrigin().replace(/^https?:\/\//, "")),
      0,
    );
    return () => window.clearTimeout(timer);
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const mobile = cleanPhone(phone);
    const slugError = getSlugError(slug);
    const problem = !name.trim()
      ? "Enter your pharmacy's name."
      : !city.trim() || !state || !/^[1-9]\d{5}$/.test(pincode)
        ? "Close this and fill in your city, state and 6-digit PIN code."
      : slugError
        ? `Website address: ${slugError}`
        : (getContactError(draft) ??
          (accepted ? null : "Please accept the terms to continue."));
    if (problem || !mobile) {
      setError(problem);
      return;
    }

    setError(null);
    setSending(true);
    try {
      await submitRequest({
        slug,
        pharmacyName: name.trim(),
        city: city.trim(),
        state,
        pincode,
        address: address.trim().replace(/\s+/g, " "),
        ownerName: ownerName.trim(),
        phone: mobile,
        email: email.trim(),
        design: { ...design, tagline: design.tagline.trim() },
        paymentRef: paymentRef.trim(),
      });
      setSent(true);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not send your request. Please try again.",
      );
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <Modal open={open} onClose={onClose} title="Request sent" size="sm">
        <CheckCircle2 className="size-10 text-accent" />
        <p className="mt-4 text-sm leading-6 text-brand-950/75">
          Our team will check it and message you on WhatsApp at{" "}
          <strong className="text-brand-950">{phone.trim()}</strong>. Once
          approved, you create a login with{" "}
          <strong className="break-words text-brand-950">{email.trim()}</strong>{" "}
          and the website is yours to run.
        </p>
        {mode === "demo" ? (
          <p className="mt-4 rounded-lg bg-amber-50 px-3.5 py-3 text-[12.5px] font-semibold leading-5 text-amber-900">
            Demo mode: this request is saved in this browser only. Nothing was
            sent. See it on the{" "}
            <Link href="/team" className="underline underline-offset-2">
              team page
            </Link>
            .
          </p>
        ) : null}
        <button
          type="button"
          onClick={onClose}
          className={`${secondaryButton} mt-6 w-full`}
        >
          Back to my design
        </button>
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Make it yours"
      description="Send us this design. Our team checks it and hands you the website."
      size={payment ? "xl" : "lg"}
      closeOnBackdrop={false}
    >
      <div className={payment ? "grid gap-6 md:grid-cols-[250px_minmax(0,1fr)]" : undefined}>
        {payment ? (
          <aside className="self-start rounded-3xl bg-brand-800 p-5 text-center text-white">
            <p className="text-sm font-extrabold">Scan to pay</p>
            {payment.amount ? (
              <p className="mt-1 text-2xl font-extrabold tabular-nums">
                ₹{payment.amount.toLocaleString("en-IN")}
              </p>
            ) : null}
            <div className="mx-auto mt-4 aspect-square w-full max-w-[200px] rounded-lg bg-white p-2">
              {qr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qr}
                  alt={`UPI payment QR code for ${COMPANY.name}`}
                  className="size-full"
                />
              ) : null}
            </div>
            <p className="mt-4 text-[13px] font-extrabold">{COMPANY.name}</p>
            <p className="mt-0.5 break-all text-xs text-white/75">
              {payment.upiId}
            </p>
            <a
              href={payment.link}
              className="mt-3 inline-block text-xs font-extrabold text-white underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Open in a UPI app
            </a>
          </aside>
        ) : null}

        <form
          onSubmit={(event) => void handleSubmit(event)}
          noValidate
          className="grid content-start gap-4 sm:grid-cols-2"
        >
          <div className="sm:col-span-2">
            <label htmlFor="claim-name" className={fieldLabel}>
              Pharmacy name
            </label>
            <input
              id="claim-name"
              value={name}
              onChange={(event) => onChange({ name: event.target.value })}
              maxLength={120}
              autoComplete="organization"
              className={textInput}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="claim-slug" className={fieldLabel}>
              Website address
            </label>
            <input
              id="claim-slug"
              value={slug}
              onChange={(event) =>
                setCustomSlug(
                  event.target.value.toLowerCase().replace(/\s+/g, "-"),
                )
              }
              maxLength={40}
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              aria-describedby="claim-slug-help"
              className={textInput}
            />
            <p
              id="claim-slug-help"
              className="mt-1.5 break-all text-xs font-semibold text-brand-600"
            >
              {host}/{slug || "your-name"}
            </p>
          </div>
          <ContactFields contact={draft} onChange={onChange} />
          {payment ? (
            <div className="sm:col-span-2">
              <label htmlFor="claim-ref" className={fieldLabel}>
                UPI transaction ID, if you&apos;ve paid
              </label>
              <input
                id="claim-ref"
                value={paymentRef}
                onChange={(event) => setPaymentRef(event.target.value)}
                maxLength={60}
                autoComplete="off"
                className={textInput}
              />
            </div>
          ) : null}
          <label className="flex cursor-pointer items-start gap-3 text-[13px] leading-5 text-brand-950/75 sm:col-span-2">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
              className="mt-0.5 size-4.5 shrink-0 accent-brand-500"
            />
            <span>
              I&apos;m responsible for everything I publish on this website, and
              I accept the{" "}
              <Link
                href="/terms"
                target="_blank"
                className="font-extrabold text-brand-600 underline underline-offset-2"
              >
                terms
              </Link>
              .
            </span>
          </label>
          {error ? (
            <p
              role="alert"
              className="rounded-lg bg-rose-50 px-3.5 py-3 text-[12.5px] font-semibold leading-5 text-rose-700 sm:col-span-2"
            >
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={sending}
            className={`${primaryButton} sm:col-span-2`}
          >
            {sending ? <Spinner className="size-4" /> : null}
            {sending ? "Sending…" : "Send for approval"}
          </button>
        </form>
      </div>
    </Modal>
  );
}
