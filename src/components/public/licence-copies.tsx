"use client";

import { useEffect, useState } from "react";
import { FileText } from "lucide-react";
import { listFiles } from "@/lib/data/files";
import type { PharmacyFile } from "@/lib/types";

/** Licence copies the owner chose to show on their site. */
export function LicenceCopies({
  pharmacyId,
  label,
}: {
  pharmacyId: string;
  label: string;
}) {
  const [files, setFiles] = useState<PharmacyFile[]>([]);

  useEffect(() => {
    if (!pharmacyId) return;
    let cancelled = false;
    listFiles(pharmacyId, "licence", true)
      .then((next) => {
        if (!cancelled) setFiles(next);
      })
      // The typed licence details are still shown without the copies.
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [pharmacyId]);

  if (files.length === 0) return null;
  return (
    <ul className="mt-4 space-y-2 border-t border-brand-950/8 pt-4">
      {files.map((file) => (
        <li key={file.id}>
          <a
            href={file.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-start gap-2 text-[13px] font-extrabold text-brand-600 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            <FileText className="mt-0.5 size-4 shrink-0" />
            <span className="break-words">
              {label}: {file.label}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
