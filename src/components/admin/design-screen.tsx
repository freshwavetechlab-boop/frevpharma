"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, Save } from "lucide-react";
import { T, useLanguage } from "@/components/providers/language-provider";
import { DesignControls } from "@/components/design/design-controls";
import { DesignPreview } from "@/components/design/design-preview";
import { useApp } from "@/components/providers/app-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Spinner } from "@/components/ui/loader";
import type { Design, Pharmacy } from "@/lib/types";

export function DesignScreen() {
  const { pharmacy } = useApp();
  if (!pharmacy) return null;
  return <DesignEditor key={pharmacy.id} pharmacy={pharmacy} />;
}

function DesignEditor({ pharmacy }: { pharmacy: Pharmacy }) {
  const { t } = useLanguage();
  const { saveProfile, uploadImage } = useApp();
  const { toast } = useToast();
  const [draft, setDraft] = useState<Design>(pharmacy.design);
  const [saving, setSaving] = useState(false);

  const dirty = JSON.stringify(draft) !== JSON.stringify(pharmacy.design);
  const update = (patch: Partial<Design>) =>
    setDraft((current) => ({ ...current, ...patch }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const design = { ...draft, tagline: draft.tagline.trim() };
      await saveProfile({ design });
      setDraft(design);
      toast({
        title: "Design saved",
        description: pharmacy.isPublished
          ? "Your public page has been updated."
          : "Publish your page in Pharmacy profile when you're ready.",
        variant: "success",
      });
    } catch (error) {
      toast({
        title: "Could not save your design",
        description:
          error instanceof Error ? error.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="animate-fade-up">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-[2rem] font-extrabold leading-none tracking-[-0.04em] text-brand-950 sm:text-[2.35rem]">
            {t("Website design")}
          </h1>
          <p className="mt-2.5 max-w-xl text-[13.5px] leading-6 text-brand-950/60">
            <T
              values={{
                profile: (
                  <Link
                    href={`/${pharmacy.slug}/admin/profile`}
                    className="font-extrabold text-brand-700 underline underline-offset-2"
                  >
                    {t("Pharmacy profile")}
                  </Link>
                ),
              }}
            >
              {"The preview changes as you edit. Visitors see it once you save. Name, address and licence are in {profile}."}
            </T>
          </p>
        </div>
        <div className="flex gap-2.5">
          <Link
            href={`/${pharmacy.slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-brand-950/10 bg-white px-4.5 text-[13px] font-extrabold text-brand-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            <ExternalLink className="size-4 text-brand-600" />
            {t("Open page")}
          </Link>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={!dirty || saving}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-brand-800 px-5 text-[13px] font-extrabold text-white transition hover:bg-brand-900 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            {saving ? (
              <Spinner className="size-4" />
            ) : (
              <Save className="size-4" />
            )}
            {saving ? t("Saving…") : dirty ? t("Save design") : t("Saved")}
          </button>
        </div>
      </div>

      <div className="mt-7 grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
        <DesignControls
          design={draft}
          onChange={update}
          uploadLogo={(file) => uploadImage(file, "logo")}
        />

        <DesignPreview
          pharmacy={{ ...pharmacy, design: draft }}
          className="h-[75dvh] xl:sticky xl:top-6 xl:h-[calc(100dvh-3rem)]"
        />
      </div>
    </div>
  );
}
