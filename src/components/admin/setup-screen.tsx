"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { T, useLanguage } from "@/components/providers/language-provider";
import { LanguageToggle } from "@/components/public/language-toggle";
import { useApp } from "@/components/providers/app-provider";
import { Logo } from "@/components/ui/brand";
import { primaryButton, secondaryButton } from "@/components/ui/styles";
import { COMPANY } from "@/lib/constants";
import { isTeamMember } from "@/lib/data/requests";

/** Shown to a signed-in person whose email has no approved website. */
export function SetupScreen({ onSignOut }: { onSignOut: () => void }) {
  const { t } = useLanguage();
  const { mode, user, refresh } = useApp();
  const [team, setTeam] = useState(false);

  useEffect(() => {
    if (mode === "demo") return;
    isTeamMember()
      .then(setTeam)
      .catch(() => undefined);
  }, [mode]);

  return (
    <div className="grid min-h-dvh place-items-center bg-paper-50 px-5 py-12">
      <div className="w-full max-w-lg rounded-3xl border border-brand-950/10 bg-white p-6 shadow-lift sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Logo />
          <LanguageToggle />
        </div>
        <h1 className="mt-7 text-2xl font-extrabold tracking-[-0.03em] text-brand-950">
          {t("No website here yet")}
        </h1>
        <p className="mt-2 break-words text-sm leading-6 text-brand-950/70">
          <T values={{ email: <strong className="text-brand-950">{user?.email}</strong> }}>
            {"Nothing has been approved for {email}. If you've sent a request, our team is still checking it. If you used a different email in the request, sign in with that one."}
          </T>
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          {team ? (
            <Link href="/team" className={primaryButton}>
              {t("Open team page")}
            </Link>
          ) : (
            <Link href="/start" className={primaryButton}>
              {t("Design a website")}
            </Link>
          )}
          <button
            type="button"
            onClick={() => void refresh().catch(() => undefined)}
            className={secondaryButton}
          >
            {t("Check again")}
          </button>
          <button type="button" onClick={onSignOut} className={secondaryButton}>
            {t("Sign out")}
          </button>
        </div>
        <a
          href={`https://wa.me/${COMPANY.whatsapp}`}
          target="_blank"
          rel="noreferrer"
          className="mt-6 inline-block text-[13px] font-extrabold text-brand-600 underline underline-offset-2"
        >
          {t("Ask us on WhatsApp")}
        </a>
      </div>
    </div>
  );
}
