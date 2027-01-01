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
import { getPaymentLink, SITE_PRICE, UPI_ID } from "@/lib/payment";
import { parsePrice } from "@/lib/utils";

const payLink =
  "mt-3 block text-xs font-extrabold text-[#00529b] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500";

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
  /** As typed. */
  paymentAmount: string;
}

/** Pay with the company's QR, attach the screenshot, then send both to the team. */
export function PaymentStep({
  details,
  sending,
  error,
  onChange,
  onBack,
  onSend,
}: {
  details: PaymentDetails;
  sending: boolean;
  error: string | null;
  onChange: (patch: Partial<PaymentDetails>) => void;
  onBack: () => void;
  onSend: () => void;
}) {
  const { t } = useLanguage();
  const amount = parsePrice(details.paymentAmount);
  const link = getPaymentLink(amount);
  const qr = useQrDataUrl(link, { width: 480, dark: "#000000" });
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
      {/* Yes Bank's blue and red, since the money goes to the account there. */}
      <section className="self-start overflow-hidden rounded-3xl border border-[#00529b]/25 bg-white text-center text-brand-950">
        <div className="border-b-4 border-[#e31b23] bg-[#00529b] px-4 py-3 text-white">
          <h3 className="text-sm font-extrabold">{t("1. Scan and pay")}</h3>
          <p className="mt-0.5 text-xs font-bold">{t("Any UPI app")}</p>
        </div>
        <div className="p-4">
          <label htmlFor="payment-amount" className={`${fieldLabel} text-left`}>
            {t("Amount (₹)")}
          </label>
          <input
            id="payment-amount"
            value={details.paymentAmount}
            onChange={(event) => onChange({ paymentAmount: event.target.value })}
            inputMode="decimal"
            maxLength={12}
            autoComplete="off"
            className={`${textInput} mb-4`}
          />
          <div className="mx-auto grid aspect-square w-full max-w-[200px] place-items-center">
            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qr}
                alt={t("UPI payment QR code for {name}", { name: COMPANY.name })}
                className="size-full"
              />
            ) : null}
          </div>
          <p className="mt-3 text-[13px] font-extrabold">{COMPANY.name}</p>
          <p className="mt-0.5 text-xs font-extrabold text-[#00529b]">YES BANK</p>
          <p className="mt-1 break-all text-xs text-brand-950/70">{UPI_ID}</p>
          <a href={encodeURI(link)} className={`${payLink} sm:hidden`}>
            {t("On this phone? Open a UPI app")}
          </a>
          {SITE_PRICE ? null : (
            <a href={`mailto:${COMPANY.email}`} className={payLink}>
              {t("Ask us the price")}
            </a>
          )}
        </div>
      </section>

      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!amount || amount <= 0) {
            setFileError("Enter the amount you paid.");
            return;
          }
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
