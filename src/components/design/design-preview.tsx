"use client";

import type { MouseEvent } from "react";
import { useLanguage } from "@/components/providers/language-provider";
import { useToast } from "@/components/providers/toast-provider";
import { PharmacyPage } from "@/components/public/public-site";
import type { Pharmacy } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * A pharmacy's site with working buttons. Links that leave the page only say
 * so: the phone number is a sample, and the site has no address yet.
 */
export function PreviewPage({
  pharmacy,
  className,
}: {
  pharmacy: Pharmacy;
  className?: string;
}) {
  const { t } = useLanguage();
  const { toast } = useToast();

  const holdLinks = (event: MouseEvent) => {
    const link = (event.target as Element).closest("a");
    if (!link || link.getAttribute("href")?.startsWith("#")) return;
    event.preventDefault();
    toast({
      title: t("This is a preview"),
      description: t("This link works once your website is live."),
      variant: "info",
    });
  };

  return (
    <div onClickCapture={holdLinks} className={className}>
      <PharmacyPage pharmacy={pharmacy} />
    </div>
  );
}

/** A scrollable copy of a pharmacy's site, beside the design controls. */
export function DesignPreview({
  pharmacy,
  className,
  zoom = "lg:[zoom:0.6]",
}: {
  pharmacy: Pharmacy;
  zoom?: string;
  className?: string;
}) {
  const { t } = useLanguage();
  return (
    <section
      aria-label={t("Website preview")}
      tabIndex={0}
      className={cn(
        "relative isolate overflow-auto rounded-3xl border border-brand-950/10 bg-white shadow-soft focus-visible:outline-2 focus-visible:outline-brand-500",
        className,
      )}
    >
      {/* Breakpoints follow the window, so on wide screens the page is scaled
          down to fit the panel. */}
      <PreviewPage pharmacy={pharmacy} className={zoom} />
    </section>
  );
}
