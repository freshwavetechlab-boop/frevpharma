"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { Spinner } from "@/components/ui/loader";
import { useQrDataUrl } from "@/components/ui/qr-code";
import {
  fieldLabel,
  primaryButton,
  secondaryButton,
  textInput,
} from "@/components/ui/styles";
import { COMPANY } from "@/lib/constants";
import { compressImage } from "@/lib/image";
import { getPayment } from "@/lib/payment";

/** Shown until a UPI ID is set. Plain text, so no app can pay anyone with it. */
const SAMPLE_QR = "FrevPharma sample QR. Do not pay.";

/** The database refuses anything longer. */
const MAX_PROOF_LENGTH = 400_000;

async function readScreenshot(file: File) {
  const options = { maxMegabytes: 15 };
  const { dataUrl } = await compressImage(file, { ...options, maxSize: 1280, quality: 0.7 });
  if (dataUrl.length <= MAX_PROOF_LENGTH) return dataUrl;
  return (await compressImage(file, { ...options, maxSize: 800, quality: 0.5 })).dataUrl;
}

export interface PaymentDetails {
  paymentProof: string;
  paymentRef: string;
}

/** Pay with the company's QR, attach the screenshot, then send both to the team. */
export function PaymentStep({
  slug,
  details,
  sending,
  error,
  onChange,
  onBack,
  onSend,
}: {
  slug: string;
  details: PaymentDetails;
  sending: boolean;
  error: string | null;
  onChange: (patch: Partial<PaymentDetails>) => void;
  onBack: () => void;
  onSend: () => void;
}) {
  const { t } = useLanguage();
  const payment = getPayment(slug);
  const qr = useQrDataUrl(payment?.link ?? SAMPLE_QR, { width: 480 });
  const [reading, setReading] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const problem = fileError ?? error;

  const handleFile = async (file: File) => {
    setReading(true);
    setFileError(null);
    try {
      onChange({ paymentProof: await readScreenshot(file) });
    } catch (readError) {
      setFileError(
        readError instanceof Error ? readError.message : "This image could not be read.",
      );
    } finally {
      setReading(false);
    }
  };

  return (
    <div className="grid gap-6 sm:grid-cols-[230px_minmax(0,1fr)]">
      <section className="self-start rounded-3xl bg-brand-800 p-5 text-center text-white">
        <h3 className="text-sm font-extrabold">{t("1. Scan and pay")}</h3>
        {payment?.amount ? (
          <p className="mt-1 text-2xl font-extrabold tabular-nums">
            ₹{payment.amount.toLocaleString("en-IN")}
          </p>
        ) : null}
        <div className="mx-auto mt-4 grid aspect-square w-full max-w-[200px] place-items-center rounded-lg bg-white p-2">
          {qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qr}
              alt={
                payment
                  ? t("UPI payment QR code for {name}", { name: COMPANY.name })
                  : t("Sample QR code, not for payment")
              }
              className="size-full"
            />
          ) : null}
        </div>
        {payment ? null : (
          <p className="mt-3 rounded bg-amber-300 px-2 py-1.5 text-xs font-extrabold text-brand-950">
            {t("Sample QR. Do not pay.")}
          </p>
        )}
        <p className="mt-4 text-[13px] font-extrabold">{COMPANY.name}</p>
        {payment ? (
          <>
            <p className="mt-0.5 break-all text-xs text-white/75">{payment.upiId}</p>
            <a
              href={payment.link}
              className="mt-3 inline-block text-xs font-extrabold text-white underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {t("On this phone? Open a UPI app")}
            </a>
          </>
        ) : (
          <a
            href={`mailto:${COMPANY.email}`}
            className="mt-2 inline-block text-xs font-extrabold text-white underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {t("Ask us how to pay")}
          </a>
        )}
      </section>

      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!details.paymentProof) {
            setFileError("Upload your payment screenshot first.");
            return;
          }
          setFileError(null);
          onSend();
        }}
        className="grid content-start gap-4"
      >
        <h3 className="text-sm font-extrabold text-brand-950">
          {t("2. Upload your payment screenshot")}
        </h3>
        {details.paymentProof ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={details.paymentProof}
            alt={t("Your payment screenshot")}
            className="h-48 w-full rounded-lg border border-brand-950/15 bg-paper-100 object-contain"
          />
        ) : null}
        <label
          className={`${secondaryButton} w-full cursor-pointer has-focus-visible:outline-2 has-disabled:opacity-50`}
        >
          {reading ? <Spinner className="size-4" /> : <Upload className="size-4" />}
          {details.paymentProof ? t("Choose another screenshot") : t("Upload screenshot")}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={reading || sending}
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void handleFile(file);
            }}
          />
        </label>
        <div>
          <label htmlFor="payment-ref" className={fieldLabel}>
            {t("UPI transaction ID (optional)")}
          </label>
          <input
            id="payment-ref"
            value={details.paymentRef}
            onChange={(event) => onChange({ paymentRef: event.target.value })}
            maxLength={60}
            autoComplete="off"
            className={textInput}
          />
        </div>
        {problem ? (
          <p
            role="alert"
            className="rounded-lg bg-rose-50 px-3.5 py-3 text-[12.5px] font-semibold leading-5 text-rose-700"
          >
            {t(problem)}
          </p>
        ) : null}
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onBack}
            disabled={sending}
            className={secondaryButton}
          >
            {t("Back")}
          </button>
          <button
            type="submit"
            disabled={sending || reading}
            className={`${primaryButton} flex-1`}
          >
            {sending ? <Spinner className="size-4" /> : null}
            {sending ? t("Sending…") : t("Send payment")}
          </button>
        </div>
        <div className="border-t border-brand-950/10 pt-4">
          <h3 className="text-sm font-extrabold text-brand-950">
            {t("3. We activate your website")}
          </h3>
          <p className="mt-1.5 text-[13px] leading-5 text-brand-950/70">
            {t("We activate your website within 2 hours of receiving your payment details, during working hours.")}{" "}
            {t("You can add or change your information any time.")}
          </p>
        </div>
      </form>
    </div>
  );
}
