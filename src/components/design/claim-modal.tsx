"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { T, useLanguage } from "@/components/providers/language-provider";
import { useApp } from "@/components/providers/app-provider";
import { Spinner } from "@/components/ui/loader";
import { Modal } from "@/components/ui/modal";
import {
  fieldLabel,
  primaryButton,
  secondaryButton,
  textInput,
} from "@/components/ui/styles";
import { registerSite } from "@/lib/data/requests";
import { cleanPhone } from "@/lib/dates";
import { getSlugError, slugify } from "@/lib/design";
import { getContactError, type Draft } from "@/lib/draft";
import { getSiteOrigin } from "@/lib/utils";
import { ContactFields } from "./contact-fields";

/** "Make it yours": takes the owner's details and emails them a login. */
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
  const { t } = useLanguage();
  const { name, city, state, pincode, design, ownerName, phone, email, address } =
    draft;
  const { mode } = useApp();
  const [customSlug, setCustomSlug] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [host, setHost] = useState("");

  const slug = customSlug ?? slugify(name);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setHost(getSiteOrigin().replace(/^https?:\/\//, "")),
      0,
    );
    return () => window.clearTimeout(timer);
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const slugError = getSlugError(slug);
    const problem = !name.trim()
      ? "Enter your pharmacy's name."
      : !city.trim() || !state || !/^[1-9]\d{5}$/.test(pincode)
        ? "Close this and fill in your city, state and 6-digit PIN code."
      : slugError
        ? t("Website address: {problem}", { problem: t(slugError) })
        : (getContactError(draft) ??
          (accepted ? null : "Please accept the terms to continue."));
    if (problem) {
      setError(problem);
      return;
    }

    setError(null);
    setSending(true);
    try {
      await registerSite({
        slug,
        pharmacyName: name.trim(),
        city: city.trim(),
        state,
        pincode,
        address: address.trim().replace(/\s+/g, " "),
        ownerName: ownerName.trim(),
        phone: cleanPhone(phone) ?? "",
        email: email.trim(),
        design: { ...design, tagline: design.tagline.trim() },
      });
      setSent(true);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not register. Please try again.",
      );
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <Modal open={open} onClose={onClose} title={t("Check your email")} size="sm">
        <CheckCircle2 className="size-10 text-accent" />
        <p className="mt-4 text-sm leading-6 text-brand-950/75">
          <T
            values={{
              email: (
                <strong className="break-words text-brand-950">{email.trim()}</strong>
              ),
            }}
          >
            {"We sent a link to {email}. Open it to choose your password, add your documents and stock, then activate your website. Check your spam folder too."}
          </T>
        </p>
        {mode === "demo" ? (
          <p className="mt-4 rounded-lg bg-amber-50 px-3.5 py-3 text-[12.5px] font-semibold leading-5 text-amber-900">
            <T
              values={{
                link: (
                  <Link href="/signup" className="underline underline-offset-2">
                    {t("Create your password")}
                  </Link>
                ),
              }}
            >
              {"Demo mode: no email is sent. {link} here instead."}
            </T>
          </p>
        ) : null}
        <button
          type="button"
          onClick={onClose}
          className={`${secondaryButton} mt-6 w-full`}
        >
          {t("Back to my design")}
        </button>
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("New user registration")}
      description={t("Fill in every field and we email you the login to your website. You pay later, when you activate it.")}
      size="lg"
      closeOnBackdrop={false}
    >
        <form
          onSubmit={(event) => void handleSubmit(event)}
          noValidate
          className="grid content-start gap-4 sm:grid-cols-2"
        >
          <ContactFields contact={draft} onChange={onChange} />
          <div className="sm:col-span-2">
            <label htmlFor="claim-name" className={fieldLabel}>
              {t("Pharmacy name")}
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
              {t("Website address")}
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
          <label className="flex cursor-pointer items-start gap-3 text-[13px] leading-5 text-brand-950/75 sm:col-span-2">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
              className="mt-0.5 size-4.5 shrink-0 accent-brand-500"
            />
            <span>
              <T
                values={{
                  terms: (
                    <Link
                      href="/terms"
                      target="_blank"
                      className="font-extrabold text-brand-600 underline underline-offset-2"
                    >
                      {t("terms")}
                    </Link>
                  ),
                }}
              >
                {"I'm responsible for everything I publish on this website, and I accept the {terms}."}
              </T>
            </span>
          </label>
          {error ? (
            <p
              role="alert"
              className="rounded-lg bg-rose-50 px-3.5 py-3 text-[12.5px] font-semibold leading-5 text-rose-700 sm:col-span-2"
            >
              {t(error)}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={sending}
            className={`${primaryButton} sm:col-span-2`}
          >
            {sending ? <Spinner className="size-4" /> : null}
            {sending ? t("Sending…") : t("Email me my login")}
          </button>
        </form>
    </Modal>
  );
}
