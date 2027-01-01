"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useApp } from "@/components/providers/app-provider";
import { PaymentStep, type PaymentDetails } from "@/components/design/payment-step";
import { Modal } from "@/components/ui/modal";
import { primaryButton } from "@/components/ui/styles";
import { listFiles } from "@/lib/data/files";
import { requestActivation } from "@/lib/data/requests";
import type { Pharmacy } from "@/lib/types";
import { getPageChecks } from "@/lib/utils";

/** What is left to fill in, then the payment that makes the website public. */
export function ActivateCard({ pharmacy }: { pharmacy: Pharmacy }) {
  const { t } = useLanguage();
  const { refresh } = useApp();
  const [hasLicence, setHasLicence] = useState(false);
  const [open, setOpen] = useState(false);
  const [payment, setPayment] = useState<PaymentDetails>({
    paymentProof: "",
    paymentRef: "",
  });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    listFiles(pharmacy.id, "licence")
      .then((files) => {
        if (!cancelled) {
          setHasLicence(files.some((file) => file.label.startsWith("Drug licence")));
        }
      })
      .catch((loadError) => {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Please try again.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [pharmacy.id]);

  if (pharmacy.activation === "pending") {
    return (
      <section
        role="status"
        className="mt-7 rounded-3xl border border-amber-600/20 bg-amber-50 p-5 sm:p-6"
      >
        <h2 className="text-lg font-extrabold text-amber-950">
          {t("We're checking your payment")}
        </h2>
        <p className="mt-1 text-sm leading-6 text-amber-900">
          {t("Your website goes live as soon as our team confirms it. You can keep editing meanwhile.")}
        </p>
      </section>
    );
  }

  const base = `/${pharmacy.slug}/admin`;
  const checks = getPageChecks(pharmacy);
  const steps = [
    { label: "Drug licence details", done: checks.licence, href: `${base}/profile` },
    { label: "Shop address", done: checks.address, href: `${base}/profile` },
    { label: "Registered pharmacist", done: checks.pharmacist, href: `${base}/profile` },
    { label: "Drug licence photo or PDF", done: hasLicence, href: `${base}/records` },
    { label: "Medicine stock", done: pharmacy.medicines.length > 0, href: `${base}/stock` },
  ];
  const complete = steps.every((step) => step.done);

  const send = async () => {
    setError(null);
    setSending(true);
    try {
      await requestActivation(
        pharmacy.id,
        payment.paymentRef.trim(),
        payment.paymentProof,
      );
      setOpen(false);
      await refresh();
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="mt-7 rounded-3xl border border-brand-950/10 bg-white p-5 shadow-soft sm:p-6">
      <h2 className="text-lg font-extrabold text-brand-950">
        {t("Activate your website")}
      </h2>
      <p className="mt-1 text-sm leading-6 text-brand-950/70">
        {t("Only you can see your website now. Fill in these details, then activate it to make it public.")}
      </p>
      {pharmacy.activation === "declined" ? (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-rose-50 px-3.5 py-3 text-[13px] font-semibold leading-5 text-rose-700"
        >
          {t("We couldn't confirm your payment. Please check it and send the screenshot again.")}
        </p>
      ) : null}
      <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {steps.map((step) => (
          <li key={step.label}>
            <Link
              href={step.href}
              className="flex items-center gap-2.5 text-sm font-bold text-brand-950 underline-offset-2 hover:underline"
            >
              {step.done ? (
                <CheckCircle2 className="size-5 shrink-0 text-emerald-600" />
              ) : (
                <Circle className="size-5 shrink-0 text-amber-600" />
              )}
              {t(step.label)}
              <span className={step.done ? "sr-only" : "text-xs text-amber-800"}>
                {step.done ? t("Done") : t("Fill in")}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {error && !open ? (
        <p role="alert" className="mt-4 text-[13px] font-semibold text-rose-700">
          {t(error)}
        </p>
      ) : null}
      <button
        type="button"
        disabled={!complete}
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        className={`${primaryButton} mt-5 w-full disabled:opacity-50 sm:w-auto`}
      >
        {t("Activate website")}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t("Payment")}
        description={t("Pay, upload the screenshot, then send it to us.")}
        size="lg"
        closeOnBackdrop={false}
      >
        <PaymentStep
          slug={pharmacy.slug}
          details={payment}
          sending={sending}
          error={error}
          onChange={(patch) => setPayment((current) => ({ ...current, ...patch }))}
          onBack={() => setOpen(false)}
          onSend={() => void send()}
        />
      </Modal>
    </section>
  );
}
