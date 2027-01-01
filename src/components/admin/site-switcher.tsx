"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { textInput } from "@/components/ui/styles";

/** Moves between the websites of one login, and adds another. */
export function SiteSwitcher({ slug }: { slug: string }) {
  const { t } = useLanguage();
  const { mode, sites } = useApp();
  const router = useRouter();
  // Demo mode holds a single website.
  if (mode === "demo") return null;

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
      {sites.length > 1 ? (
        <select
          aria-label={t("Choose a website")}
          value={slug}
          onChange={(event) => router.push(`/${event.target.value}/admin`)}
          className={`${textInput} w-auto max-w-full`}
        >
          {sites.map((site) => (
            <option key={site.slug} value={site.slug}>
              {site.name} (/{site.slug})
            </option>
          ))}
        </select>
      ) : null}
      <Link
        href="/start"
        className="inline-flex items-center gap-1.5 text-[13px] font-extrabold text-brand-700 underline underline-offset-2"
      >
        <Plus className="size-4" />
        {t("Add another website")}
      </Link>
    </div>
  );
}
