"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { listFiles } from "@/lib/data/files";
import type { Pharmacy } from "@/lib/types";
import { getPageChecks } from "@/lib/utils";
import { ActivateButton } from "./activate-button";

/** Pay to make the website public, and the information still to add. */
export function ActivateCard({ pharmacy }: { pharmacy: Pharmacy }) {
  const { t } = useLanguage();
  const [hasLicence, setHasLicence] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    listFiles(pharmacy.id, "licence")
      .then((files) => {
        if (!cancelled) {
          setHasLicence(files.some((file) => file.label.startsWith("Drug licence")));
        }
      })
      .catch((loadError) => {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Please try again.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [pharmacy.id]);

  const base = `/${pharmacy.slug}/admin`;
  const checks = getPageChecks(pharmacy);
  const details = [
    { label: "Drug licence details", done: checks.licence, href: `${base}/profile` },
    { label: "Shop address", done: checks.address, href: `${base}/profile` },
    { label: "Registered pharmacist", done: checks.pharmacist, href: `${base}/profile` },
    { label: "Drug licence photo or PDF", done: hasLicence, href: `${base}/records` },
    { label: "Medicine stock", done: pharmacy.medicines.length > 0, href: `${base}/stock` },
  ];

  return (
    <section className="mt-7 rounded-3xl border border-brand-950/10 bg-white p-5 shadow-soft sm:p-6">
      {pharmacy.activation === "pending" ? (
        <div role="status" className="rounded-lg bg-amber-50 px-4 py-3.5 text-amber-950">
          <h2 className="text-lg font-extrabold">{t("We're checking your payment")}</h2>
          <p className="mt-1 text-sm leading-6">
            {t("We activate your website within 2 hours of receiving your payment details, during working hours.")}
          </p>
        </div>
      ) : (
        <>
          <h2 className="text-lg font-extrabold text-brand-950">
            {t("Activate your website")}
          </h2>
          <p className="mt-1 text-sm leading-6 text-brand-950/70">
            {t("Only you can see your website now. Pay any time to make it public.")}
          </p>
          {pharmacy.activation === "declined" ? (
            <p
              role="alert"
              className="mt-4 rounded-lg bg-rose-50 px-3.5 py-3 text-[13px] font-semibold leading-5 text-rose-700"
            >
              {t("We couldn't confirm your payment. Please check it and send the screenshot again.")}
            </p>
          ) : null}
          <ActivateButton pharmacy={pharmacy} className="mt-4 w-full sm:w-auto" />
        </>
      )}

      <h3 className="mt-6 border-t border-brand-950/10 pt-5 text-sm font-extrabold text-brand-950">
        {t("Your information")}
      </h3>
      <p className="mt-1 text-[13px] leading-5 text-brand-950/70">
        {t("Add or change it any time, before or after you pay.")}
      </p>
      <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {details.map((detail) => (
          <li key={detail.label}>
            <Link
              href={detail.href}
              className="flex items-center gap-2.5 text-sm font-bold text-brand-950 underline-offset-2 hover:underline"
            >
              {detail.done ? (
                <CheckCircle2 className="size-5 shrink-0 text-emerald-600" />
              ) : (
                <Circle className="size-5 shrink-0 text-brand-950/35" />
              )}
              {t(detail.label)}
              <span className={detail.done ? "sr-only" : "text-xs text-brand-600"}>
                {detail.done ? t("Done") : t("Add")}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {error ? (
        <p role="alert" className="mt-4 text-[13px] font-semibold text-rose-700">
          {t(error)}
        </p>
      ) : null}
    </section>
  );
}
