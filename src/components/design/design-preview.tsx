"use client";

import { useLanguage } from "@/components/providers/language-provider";
import { PharmacyPage } from "@/components/public/public-site";
import type { Pharmacy } from "@/lib/types";
import { cn } from "@/lib/utils";

/** A scrollable, non-clickable copy of a pharmacy's site. */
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
      <div inert className={zoom}>
        <PharmacyPage pharmacy={pharmacy} />
      </div>
    </section>
  );
}
