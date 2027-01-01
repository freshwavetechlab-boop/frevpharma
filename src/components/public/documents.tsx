"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, FileX } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { listFiles } from "@/lib/data/files";
import type { Dictionary } from "@/lib/i18n";
import type { PharmacyFile } from "@/lib/types";

/** Licences and other documents the owner uploaded, shown on the page itself. */
export function Documents({
  pharmacyId,
  showEmpty,
  t,
}: {
  pharmacyId: string;
  /** Say so when nothing is shown, instead of leaving the section out. */
  showEmpty: boolean;
  t: Dictionary;
}) {
  const { t: translate } = useLanguage();
  const [files, setFiles] = useState<PharmacyFile[] | null>(null);

  useEffect(() => {
    if (!pharmacyId) return;
    let cancelled = false;
    listFiles(pharmacyId, "licence", { publicOnly: true })
      .then((next) => {
        if (!cancelled) setFiles(next);
      })
      // The typed licence details are still shown without the copies.
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [pharmacyId]);

  // Null while loading or after an error, when "not shown" could be untrue.
  if (!files || (files.length === 0 && !showEmpty)) return null;
  return (
    <section id="documents" className="container-page scroll-mt-24 pt-6 sm:pt-8">
      <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-brand-950 sm:text-[1.75rem]">
        {t.documentsTitle}
      </h2>
      {files.length === 0 ? (
        <p className="mt-5 flex items-center gap-3 rounded-3xl border border-dashed border-brand-950/20 bg-white p-5 text-sm font-bold text-brand-950/70">
          <FileX className="size-5 shrink-0" />
          {t.documentsEmpty}
        </p>
      ) : null}
      <ul className="mt-5 grid empty:hidden gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {files.map((file) => (
          <li
            key={file.id}
            className="overflow-hidden rounded-3xl border border-brand-950/8 bg-white shadow-soft"
          >
            {file.isPdf ? (
              // Phones that can't draw a PDF in the page still get the link below.
              <object
                data={file.url}
                type="application/pdf"
                aria-label={translate(file.label)}
                className="h-96 w-full bg-paper-100"
              />
            ) : (
              <a href={file.url} target="_blank" rel="noreferrer" tabIndex={-1}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={file.url}
                  alt={translate(file.label)}
                  loading="lazy"
                  className="h-96 w-full bg-paper-100 object-contain"
                />
              </a>
            )}
            <a
              href={file.url}
              target="_blank"
              rel="noreferrer"
              className="flex items-start justify-between gap-4 border-t border-brand-950/8 p-4 text-sm font-extrabold text-brand-950 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-500"
            >
              <span className="min-w-0 break-words">{translate(file.label)}</span>
              <span className="inline-flex shrink-0 items-center gap-1 text-brand-600">
                {t.openDocument}
                <ArrowUpRight className="size-4" />
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
