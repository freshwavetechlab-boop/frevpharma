"use client";

import { useLanguage } from "@/components/providers/language-provider";
import { TERMS } from "@/lib/terms";

export function TermsText() {
  const { language } = useLanguage();
  return TERMS[language].trim().split("\n").map((line, index) => {
    if (line.startsWith("## ")) {
      return (
        <h2 key={index} className="mt-9 text-lg font-extrabold text-brand-950">
          {line.slice(3)}
        </h2>
      );
    }
    const bullet = line.startsWith("- ");
    return (
      <p
        key={index}
        role={bullet ? "listitem" : undefined}
        className={
          bullet
            ? "ml-5 mt-2 list-item list-disc text-[15px] leading-7 text-brand-950/80 marker:text-accent"
            : "mt-3 text-[15px] leading-7 text-brand-950/80"
        }
      >
        {bullet ? line.slice(2) : line}
      </p>
    );
  });
}
