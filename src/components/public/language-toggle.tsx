"use client";

import { useLanguage } from "@/components/providers/language-provider";
import type { Language } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function LanguageToggle() {
  const { language, setLanguage, t } = useLanguage();
  const options: Array<{ value: Language; label: string }> = [
    { value: "en", label: "EN" },
    { value: "hi", label: "हिंदी" },
  ];

  return (
    <div
      role="group"
      aria-label={t("Choose language")}
      className="shrink-0 inline-flex items-center rounded-full border border-brand-950/10 bg-white/75 p-0.5 shadow-sm backdrop-blur"
    >
      {options.map((option) => {
        const active = language === option.value;
        return (
          <button
            key={option.value}
            type="button"
            lang={option.value}
            aria-pressed={active}
            onClick={() => setLanguage(option.value)}
            className={cn(
              "rounded-full px-2.5 py-1.5 text-[11.5px] font-extrabold leading-none transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 sm:px-3",
              active
                ? "bg-brand-800 text-white shadow-sm"
                : "text-brand-950/55 hover:text-brand-950",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
