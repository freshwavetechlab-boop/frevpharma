"use client";

import { useState } from "react";
import { useLanguage } from "@/components/providers/language-provider";
import { useApp } from "@/components/providers/app-provider";
import { PaymentStep, type PaymentDetails } from "@/components/design/payment-step";
import { Modal } from "@/components/ui/modal";
import { primaryButton } from "@/components/ui/styles";
import { requestActivation } from "@/lib/data/requests";
import { SITE_PRICE } from "@/lib/payment";
import type { Pharmacy } from "@/lib/types";
import { parsePrice } from "@/lib/utils";

/**
 * Opens the payment popup. The owner can pay any time after logging in, however
 * little they have filled in. Hidden while a payment is checked, and once live.
 */
export function ActivateButton({
  pharmacy,
  className,
}: {
  pharmacy: Pharmacy;
  className?: string;
}) {
  const { t } = useLanguage();
  const { refresh } = useApp();
  const [open, setOpen] = useState(false);
  const [payment, setPayment] = useState<PaymentDetails>({
    paymentProof: "",
    paymentRef: "",
    paymentAmount: SITE_PRICE,
  });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (pharmacy.activation === "pending" || pharmacy.activation === "approved") {
    return null;
  }

  const send = async () => {
    setError(null);
    setSending(true);
    try {
      await requestActivation(
        pharmacy.id,
        payment.paymentRef.trim(),
        payment.paymentProof,
        parsePrice(payment.paymentAmount),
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
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        className={`${primaryButton} ${className ?? ""}`}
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
          details={payment}
          sending={sending}
          error={error}
          onChange={(patch) => setPayment((current) => ({ ...current, ...patch }))}
          onBack={() => setOpen(false)}
          onSend={() => void send()}
        />
      </Modal>
    </>
  );
}
