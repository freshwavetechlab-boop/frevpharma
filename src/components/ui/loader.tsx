"use client";

import { useLanguage } from "@/components/providers/language-provider";
import { cn } from "@/lib/utils";

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block size-5 animate-spin rounded-full border-2 border-current border-r-transparent",
        className,
      )}
    />
  );
}

export function FullPageLoader({ label = "Loading…" }: { label?: string }) {
  const { t } = useLanguage();
  return (
    <div className="grid min-h-dvh place-items-center bg-paper-50 px-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <span className="relative grid size-14 place-items-center rounded-2xl bg-brand-700 text-white shadow-soft">
          <span className="absolute inset-0 animate-ping rounded-2xl bg-brand-500/25" />
          <svg viewBox="0 0 24 24" className="relative size-6" fill="none">
            <path
              d="M9.4 3.2h5.2v6.2h6.2v5.2h-6.2v6.2H9.4v-6.2H3.2V9.4h6.2V3.2Z"
              fill="currentColor"
            />
          </svg>
        </span>
        <p className="text-sm font-semibold text-brand-950/60">{t(label)}</p>
      </div>
    </div>
  );
}
