import type { Metadata } from "next";
import { T } from "@/components/providers/language-provider";
import { LanguageToggle } from "@/components/public/language-toggle";
import { BackLink, Logo } from "@/components/ui/brand";
import { COMPANY } from "@/lib/constants";
import { TermsText } from "./terms-text";

export const metadata: Metadata = {
  title: "Terms and Conditions",
};

export default function TermsPage() {
  return (
    <div className="min-h-dvh bg-paper-50">
      <header className="border-b border-brand-950/10 bg-white">
        <div className="container-page flex h-18 items-center justify-between gap-3">
          <Logo />
          <LanguageToggle />
        </div>
      </header>
      <main className="container-page py-12">
        <div className="mb-6">
          <BackLink>
            <T>Home</T>
          </BackLink>
        </div>
        <div className="max-w-2xl">
          <h1 className="text-[2.2rem] font-extrabold leading-tight tracking-[-0.04em] text-brand-950">
            <T>Terms and Conditions</T>
          </h1>
          <p className="mt-3 text-[15px] font-bold text-brand-950/70">
            <T values={{ company: COMPANY.name }}>{"A product of {company}"}</T>
          </p>
          <TermsText />
          <p className="mt-9 text-[15px] font-extrabold leading-7 text-brand-950">
            {COMPANY.name}
            <br />
            <a
              href="https://frevo.co.in"
              target="_blank"
              rel="noreferrer"
              className="text-brand-600 underline underline-offset-2"
            >
              https://frevo.co.in
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
