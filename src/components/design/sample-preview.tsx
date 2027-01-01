"use client";

import Image from "next/image";
import Link from "next/link";
import english from "@/assets/example-en.webp";
import hindi from "@/assets/example-hi.webp";
import { useLanguage } from "@/components/providers/language-provider";

/**
 * A picture of /demo for the home page. The real page would have to download
 * and run first, leaving a blank space until then. Take new pictures
 * (1280 x 940) when the public page's design changes.
 */
export function SamplePreview() {
  const { language, t } = useLanguage();
  return (
    <Link
      href="/demo"
      className="block overflow-hidden rounded-3xl border border-brand-950/10 bg-white shadow-soft transition hover:border-brand-500"
    >
      <Image
        src={language === "hi" ? hindi : english}
        alt={t("See an example")}
        loading="eager"
        sizes="(min-width: 1024px) 600px, 100vw"
        className="h-auto w-full"
      />
    </Link>
  );
}
