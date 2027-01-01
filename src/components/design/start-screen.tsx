"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Eye, Sparkles } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { LanguageToggle } from "@/components/public/language-toggle";
import { BackLink, Logo } from "@/components/ui/brand";
import { FullPageLoader } from "@/components/ui/loader";
import {
  fieldLabel,
  primaryButton,
  secondaryButton,
  textInput,
} from "@/components/ui/styles";
import { INDIAN_STATES } from "@/lib/constants";
import { saveLead } from "@/lib/data/requests";
import { cleanPhone } from "@/lib/dates";
import { slugify } from "@/lib/design";
import { isEmail, readDraft, saveDraft, type Draft } from "@/lib/draft";
import { compressImage } from "@/lib/image";
import { lookupPincode } from "@/lib/pincode";
import { createPreviewPharmacy } from "@/lib/seed";
import { ClaimModal } from "./claim-modal";
import { DesignControls } from "./design-controls";
import { DesignPreview, PreviewPage } from "./design-preview";

/** How long a visitor looks at the full preview before the popup opens. */
const POPUP_DELAY_MS = 6000;

/** Visitors design a site here without an account. */
export function StartScreen() {
  const { t } = useLanguage();
  const { user } = useApp();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [prompted, setPrompted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Read after hydration, so the server and first browser render match.
  useEffect(() => {
    const timer = window.setTimeout(() => setDraft(readDraft()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (draft) saveDraft(draft);
  }, [draft]);

  useEffect(() => {
    if (!previewing || prompted) return;
    const timer = window.setTimeout(() => {
      setPrompted(true);
      setClaiming(true);
    }, POPUP_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [previewing, prompted]);

  if (!draft) return <FullPageLoader label={t("Opening the designer…")} />;

  const update = (patch: Partial<Draft>) =>
    setDraft((current) => (current ? { ...current, ...patch } : current));
  const changePincode = async (pincode: string) => {
    update({ pincode });
    const place = await lookupPincode(pincode);
    // Skipped if they have typed something else meanwhile.
    setDraft((current) =>
      place && current?.pincode === pincode && current.city === draft.city
        ? { ...current, ...place }
        : current,
    );
  };
  const pharmacy = createPreviewPharmacy(
    draft.name,
    draft,
    slugify(draft.name),
    draft.design,
  );
  const openClaim = () => {
    setPrompted(true);
    setClaiming(true);
  };
  const openPreview = () => {
    // Someone logged in is already known to the team.
    if (!user) {
      const phone = cleanPhone(draft.phone);
      const email = draft.email.trim();
      if (!phone || (email && !isEmail(email))) {
        setError(phone ? "Enter a valid email address." : "Enter a 10-digit mobile number.");
        document.getElementById(phone ? "start-email" : "start-phone")?.focus();
        return;
      }
      void saveLead({ ...draft, phone, email });
    }
    setError(null);
    setPreviewing(true);
    window.scrollTo(0, 0);
  };
  const claimButton = (
    <button type="button" onClick={openClaim} className={primaryButton}>
      <Sparkles className="size-4" />
      {t("Make it yours")}
    </button>
  );
  const previewButton = (
    <button
      type="button"
      onClick={openPreview}
      className={secondaryButton}
    >
      <Eye className="size-4" />
      {t("Preview")}
    </button>
  );

  return (
    <>
      {previewing ? (
        <div className="pb-36 sm:pb-24">
          <PreviewPage pharmacy={pharmacy} />
          <div className="fixed inset-x-0 bottom-0 z-50 border-t border-brand-950/10 bg-white shadow-lift">
            <div className="container-page flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="order-first flex w-full justify-center sm:order-none sm:w-auto">
                <LanguageToggle />
              </div>
              <button
                type="button"
                onClick={() => setPreviewing(false)}
                className={secondaryButton}
              >
                <ArrowLeft className="size-4" />
                {t("Edit")}
              </button>
              <p className="hidden text-[13px] font-semibold text-brand-950/65 md:block">
                {t("This is what your customers will see. Stock and licence details are samples.")}
              </p>
              {claimButton}
            </div>
          </div>
        </div>
      ) : (
        <div className="min-h-dvh bg-paper-50">
          <header className="border-b border-brand-950/10 bg-white">
            <div className="container-page flex min-h-18 flex-wrap items-center justify-between gap-2 py-3">
              <Logo />
              <LanguageToggle />
            </div>
          </header>

          <main className="container-page py-8 pb-12">
            <div className="mb-5">
              {user ? (
                <BackLink href="/admin">{t("Back to my dashboard")}</BackLink>
              ) : (
                <BackLink>{t("Home")}</BackLink>
              )}
            </div>
            <h1 className="text-[2rem] font-extrabold leading-none tracking-[-0.04em] text-brand-950 sm:text-[2.35rem]">
              {t("Design your website")}
            </h1>
            <p className="mt-2.5 max-w-xl text-sm leading-6 text-brand-950/65">
              {t("No account needed. When you press Preview, our team receives the details you filled in so we can help you.")}
            </p>

            <div className="mt-7 grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
              <div className="min-w-0 space-y-4">
                <div className="space-y-4 rounded-3xl border border-brand-950/10 bg-white p-5 shadow-soft">
                  <div>
                    <label htmlFor="start-name" className={fieldLabel}>
                      {t("Pharmacy name")}
                    </label>
                    <input
                      id="start-name"
                      value={draft.name}
                      onChange={(event) => update({ name: event.target.value })}
                      maxLength={120}
                      autoComplete="organization"
                      placeholder={t("e.g. Sharma Medical Store")}
                      className={textInput}
                    />
                  </div>
                  <div>
                    <label htmlFor="start-pincode" className={fieldLabel}>
                      {t("PIN code")}
                    </label>
                    <input
                      id="start-pincode"
                      value={draft.pincode}
                      onChange={(event) =>
                        void changePincode(
                          event.target.value.replace(/\D/g, "").slice(0, 6),
                        )
                      }
                      inputMode="numeric"
                      autoComplete="postal-code"
                      placeholder={t("6-digit PIN code")}
                      className={textInput}
                    />
                  </div>
                  <div>
                    <label htmlFor="start-city" className={fieldLabel}>
                      {t("City")}
                    </label>
                    <input
                      id="start-city"
                      value={draft.city}
                      onChange={(event) => update({ city: event.target.value })}
                      maxLength={80}
                      autoComplete="address-level2"
                      placeholder={t("City or district")}
                      className={textInput}
                    />
                  </div>
                  <div>
                    <label htmlFor="start-state" className={fieldLabel}>
                      {t("State")}
                    </label>
                    <select
                      id="start-state"
                      value={draft.state}
                      onChange={(event) => update({ state: event.target.value })}
                      autoComplete="address-level1"
                      className={textInput}
                    >
                      <option value="">{t("Select state")}</option>
                      {INDIAN_STATES.map((state) => (
                        <option key={state} value={state}>{t(state)}</option>
                      ))}
                    </select>
                  </div>
                  {user ? null : (
                    <>
                      <div>
                        <label htmlFor="start-phone" className={fieldLabel}>
                          {t("Mobile number")}
                        </label>
                        <input
                          id="start-phone"
                          type="tel"
                          value={draft.phone}
                          onChange={(event) => update({ phone: event.target.value })}
                          required
                          maxLength={20}
                          autoComplete="tel"
                          placeholder={t("10-digit mobile number")}
                          className={textInput}
                        />
                      </div>
                      <div>
                        <label htmlFor="start-email" className={fieldLabel}>
                          {t("Email (optional)")}
                        </label>
                        <input
                          id="start-email"
                          type="email"
                          value={draft.email}
                          onChange={(event) => update({ email: event.target.value })}
                          maxLength={200}
                          autoComplete="email"
                          className={textInput}
                        />
                      </div>
                    </>
                  )}
                </div>
                <DesignControls
                  design={draft.design}
                  onChange={(patch) =>
                    setDraft((current) =>
                      current
                        ? { ...current, design: { ...current.design, ...patch } }
                        : current,
                    )
                  }
                  uploadLogo={async (file) =>
                    (await compressImage(file, { maxSize: 200, type: "image/png" }))
                      .dataUrl
                  }
                />
                {error ? (
                  <p role="alert" className="rounded-lg bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                    {t(error)}
                  </p>
                ) : null}
                <div className="grid grid-cols-2 gap-2 *:px-3">
                  {previewButton}
                  {claimButton}
                </div>
              </div>
              <DesignPreview
                pharmacy={pharmacy}
                className="h-[75dvh] lg:sticky lg:top-6 lg:h-[calc(100dvh-3rem)]"
              />
            </div>
          </main>
        </div>
      )}

      <ClaimModal
        open={claiming}
        onClose={() => setClaiming(false)}
        draft={draft}
        onChange={update}
      />
    </>
  );
}
