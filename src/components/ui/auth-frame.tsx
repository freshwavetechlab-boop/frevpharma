"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useLanguage } from "@/components/providers/language-provider";
import { LanguageToggle } from "@/components/public/language-toggle";
import { COMPANY } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Logo } from "./brand";

/**
 * Formal page around login and registration. It always names the company that
 * runs the site: it must never look like it belongs to a government body, so no
 * emblems, flags or department names here.
 */
export function AuthFrame({
  title,
  tab,
  notesTitle,
  notes,
  children,
}: {
  title: string;
  /** Shows the Login / New user tabs, with this one selected. */
  tab?: "login" | "register";
  notesTitle: string;
  notes: string[];
  children: ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <div className="flex min-h-dvh flex-col bg-paper-100">
      <div className="bg-brand-950 text-white">
        <div className="container-page flex min-h-9 items-center justify-between gap-4 py-2 text-xs font-semibold">
          <p>{t("Pharmacy Information Websites")}</p>
          <LanguageToggle />
        </div>
      </div>
      <header className="border-b-4 border-brand-700 bg-white">
        <div className="container-page flex h-20 items-center justify-between gap-4">
          <div>
            <Logo />
            <p className="mt-1 text-[11px] font-semibold text-brand-950/65">
              {t("By {company}", { company: COMPANY.name })}
            </p>
          </div>
          <Link
            href="/"
            className="text-[13px] font-bold text-brand-700 underline underline-offset-4"
          >
            {t("Home")}
          </Link>
        </div>
      </header>

      <main className="container-page flex-1 py-8 sm:py-12">
        <div className="mx-auto grid max-w-5xl items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section className="border border-brand-950/20 bg-white">
            {tab ? (
              <nav
                aria-label={t("Login or register")}
                className="grid grid-cols-2 border-b border-brand-950/20 bg-paper-50 text-center text-sm font-extrabold"
              >
                {(
                  [
                    ["login", "/admin", t("Login")],
                    ["register", "/start/register", t("New user")],
                  ] as const
                ).map(([key, href, label]) => (
                  <Link
                    key={key}
                    href={href}
                    aria-current={tab === key ? "page" : undefined}
                    className={cn(
                      "border-t-4 px-4 py-3.5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-500",
                      tab === key
                        ? "border-brand-700 bg-white text-brand-950"
                        : "border-transparent text-brand-700 hover:bg-white",
                    )}
                  >
                    {label}
                  </Link>
                ))}
              </nav>
            ) : null}
            <div className="p-5 sm:p-8">
              <h1 className="text-2xl font-extrabold tracking-[-0.02em] text-brand-950">
                {title}
              </h1>
              <div className="mt-6 border-t border-brand-950/15 pt-6">
                {children}
              </div>
            </div>
          </section>

          <aside className="border border-brand-950/20 bg-white">
            <h2 className="bg-brand-800 px-5 py-3 text-sm font-extrabold text-white">
              {notesTitle}
            </h2>
            <ol className="list-decimal space-y-3 py-5 pl-9 pr-5 text-[13px] leading-5 text-brand-950/80 marker:font-bold">
              {notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ol>
            <p className="border-t border-brand-950/15 px-5 py-4 text-[13px] leading-5 text-brand-950/80">
              {t("Need help? Email")}{" "}
              <a
                href={`mailto:${COMPANY.email}`}
                className="font-bold text-brand-700 underline underline-offset-2"
              >
                {COMPANY.email}
              </a>
            </p>
          </aside>
        </div>
      </main>

      <footer className="border-t border-brand-950/15 bg-white">
        <div className="container-page flex flex-wrap justify-between gap-x-6 gap-y-2 py-5 text-xs font-semibold text-brand-950/70">
          <p>
            © {COMPANY.name}
          </p>
          <Link href="/terms" className="underline underline-offset-2">
            {t("Terms")}
          </Link>
        </div>
      </footer>
    </div>
  );
}
