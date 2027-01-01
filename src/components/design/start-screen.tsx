"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Eye, Sparkles } from "lucide-react";
import { PharmacyPage } from "@/components/public/public-site";
import { Logo } from "@/components/ui/brand";
import { FullPageLoader } from "@/components/ui/loader";
import {
  fieldLabel,
  primaryButton,
  secondaryButton,
  textInput,
} from "@/components/ui/styles";
import { INDIAN_STATES, STORAGE_KEYS } from "@/lib/constants";
import { DEFAULT_DESIGN, parseDesign, slugify } from "@/lib/design";
import { compressImage } from "@/lib/image";
import { createPreviewPharmacy } from "@/lib/seed";
import type { Design } from "@/lib/types";
import { ClaimModal } from "./claim-modal";
import { DesignControls } from "./design-controls";
import { DesignPreview } from "./design-preview";

/** How long a visitor looks at the full preview before the popup opens. */
const POPUP_DELAY_MS = 6000;

interface Draft {
  name: string;
  city: string;
  state: string;
  pincode: string;
  design: Design;
}

function readDraft(): Draft {
  try {
    const raw = JSON.parse(
      window.localStorage.getItem(STORAGE_KEYS.draft) ?? "{}",
    ) as Partial<Draft>;
    return {
      name: typeof raw.name === "string" ? raw.name : "",
      city: typeof raw.city === "string" ? raw.city : "",
      state: typeof raw.state === "string" ? raw.state : "",
      pincode: typeof raw.pincode === "string" ? raw.pincode : "",
      design: parseDesign(raw.design),
    };
  } catch {
    return { name: "", city: "", state: "", pincode: "", design: DEFAULT_DESIGN };
  }
}

/** Visitors design a site here without an account. */
export function StartScreen() {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [prompted, setPrompted] = useState(false);

  // Read after hydration, so the server and first browser render match.
  useEffect(() => {
    const timer = window.setTimeout(() => setDraft(readDraft()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!draft) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.draft, JSON.stringify(draft));
    } catch {
      // The design still works until the tab is closed.
    }
  }, [draft]);

  useEffect(() => {
    if (!previewing || prompted) return;
    const timer = window.setTimeout(() => {
      setPrompted(true);
      setClaiming(true);
    }, POPUP_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [previewing, prompted]);

  if (!draft) return <FullPageLoader label="Opening the designer…" />;

  const update = (patch: Partial<Draft>) =>
    setDraft((current) => (current ? { ...current, ...patch } : current));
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
  const claimButton = (
    <button type="button" onClick={openClaim} className={primaryButton}>
      <Sparkles className="size-4" />
      Make it yours
    </button>
  );

  return (
    <>
      {previewing ? (
        <div className="pb-24">
          <div inert>
            <PharmacyPage
              pharmacy={pharmacy}
              language="en"
              onLanguageChange={() => undefined}
            />
          </div>
          <div className="fixed inset-x-0 bottom-0 z-50 border-t border-brand-950/10 bg-white shadow-lift">
            <div className="container-page flex items-center justify-between gap-3 py-3">
              <button
                type="button"
                onClick={() => setPreviewing(false)}
                className={secondaryButton}
              >
                <ArrowLeft className="size-4" />
                Edit
              </button>
              <p className="hidden text-[13px] font-semibold text-brand-950/65 md:block">
                This is what your customers will see. Stock and licence details
                are samples.
              </p>
              {claimButton}
            </div>
          </div>
        </div>
      ) : (
        <div className="min-h-dvh bg-paper-50">
          <header className="border-b border-brand-950/10 bg-white">
            <div className="container-page flex h-18 items-center justify-between gap-3">
              <Logo />
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewing(true);
                    window.scrollTo(0, 0);
                  }}
                  className={secondaryButton}
                >
                  <Eye className="size-4" />
                  Preview
                </button>
                <span className="hidden sm:inline-flex">{claimButton}</span>
              </div>
            </div>
          </header>

          <main className="container-page py-8 pb-28 sm:pb-12">
            <h1 className="text-[2rem] font-extrabold leading-none tracking-[-0.04em] text-brand-950 sm:text-[2.35rem]">
              Design your website
            </h1>
            <p className="mt-2.5 max-w-xl text-sm leading-6 text-brand-950/65">
              No account needed. Your design is kept in this browser until you
              send it to us.
            </p>

            <div className="mt-7 grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
              <div className="min-w-0 space-y-4">
                <div className="space-y-4 rounded-3xl border border-brand-950/10 bg-white p-5 shadow-soft">
                  <div>
                    <label htmlFor="start-name" className={fieldLabel}>
                      Pharmacy name
                    </label>
                    <input
                      id="start-name"
                      value={draft.name}
                      onChange={(event) => update({ name: event.target.value })}
                      maxLength={120}
                      autoComplete="organization"
                      placeholder="e.g. Sharma Medical Store"
                      className={textInput}
                    />
                  </div>
                  <div>
                    <label htmlFor="start-city" className={fieldLabel}>
                      City
                    </label>
                    <input
                      id="start-city"
                      value={draft.city}
                      onChange={(event) => update({ city: event.target.value })}
                      maxLength={80}
                      autoComplete="address-level2"
                      placeholder="City or district"
                      className={textInput}
                    />
                  </div>
                  <div>
                    <label htmlFor="start-state" className={fieldLabel}>
                      State
                    </label>
                    <select
                      id="start-state"
                      value={draft.state}
                      onChange={(event) => update({ state: event.target.value })}
                      autoComplete="address-level1"
                      className={textInput}
                    >
                      <option value="">Select state</option>
                      {INDIAN_STATES.map((state) => (
                        <option key={state}>{state}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="start-pincode" className={fieldLabel}>
                      PIN code
                    </label>
                    <input
                      id="start-pincode"
                      value={draft.pincode}
                      onChange={(event) =>
                        update({
                          pincode: event.target.value.replace(/\D/g, "").slice(0, 6),
                        })
                      }
                      inputMode="numeric"
                      autoComplete="postal-code"
                      placeholder="6-digit PIN code"
                      className={textInput}
                    />
                  </div>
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
              </div>
              <DesignPreview
                pharmacy={pharmacy}
                className="h-[75dvh] lg:sticky lg:top-6 lg:h-[calc(100dvh-3rem)]"
              />
            </div>
          </main>

          <div className="fixed inset-x-0 bottom-0 z-40 flex border-t border-brand-950/10 bg-white p-3 *:flex-1 sm:hidden">
            {claimButton}
          </div>
        </div>
      )}

      <ClaimModal
        open={claiming}
        onClose={() => setClaiming(false)}
        name={draft.name}
        city={draft.city}
        state={draft.state}
        pincode={draft.pincode}
        design={draft.design}
        onNameChange={(name) => update({ name })}
      />
    </>
  );
}
