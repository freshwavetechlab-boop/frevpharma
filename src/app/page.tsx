import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SamplePreview } from "@/components/design/sample-preview";
import { T } from "@/components/providers/language-provider";
import { LanguageToggle } from "@/components/public/language-toggle";
import { Logo } from "@/components/ui/brand";
import { primaryButton, secondaryButton } from "@/components/ui/styles";
import { COMPANY } from "@/lib/constants";

export const metadata: Metadata = {
  title: { absolute: "FrevoPharma · A website for your pharmacy" },
  description:
    "Design your pharmacy's website, see it straight away, and make it yours. Show your licence, pharmacist and weekly medicine stock.",
};

const steps = [
  {
    title: "Design it",
    body: "Add your shop's name, colours and logo. No account needed.",
  },
  {
    title: "Make it yours",
    body: "Like the preview? Send us the design in one short form.",
  },
  {
    title: "Run it yourself",
    body: "We check your request and hand it over. Then you add licences, stock and dated stock photos.",
  },
];

const footerLink =
  "font-bold text-brand-950/70 underline-offset-4 hover:text-brand-950 hover:underline";

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col bg-paper-50">
      <header className="border-b border-brand-950/10 bg-white">
        <div className="container-page flex flex-wrap items-center justify-between gap-3 py-4">
          <Logo />
          <div className="flex w-full items-center justify-between gap-2.5 sm:w-auto">
            <LanguageToggle />
            <Link href="/admin" className={secondaryButton}>
              <T>Owner login</T>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div className="container-page grid items-center gap-12 py-14 lg:grid-cols-[0.95fr_1.05fr] lg:py-20">
          <div>
            <h1 className="text-balance text-[2.6rem] font-extrabold leading-[1.05] tracking-[-0.04em] text-brand-950 sm:text-[3.4rem]">
              <T>{"Your pharmacy's website."}</T>{" "}
              <span className="text-brand-500"><T>Design it now.</T></span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-brand-950/70">
              <T>
                {"Show customers your licence, registered pharmacist and which medicines are in stock this week, in English and Hindi."}
              </T>
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/start" className={primaryButton}>
                <T>Design your website</T>
                <ArrowRight className="size-4" />
              </Link>
              <Link href="/demo" className={secondaryButton}>
                <T>See an example</T>
              </Link>
            </div>
          </div>
          <SamplePreview className="h-[380px] lg:h-[520px]" />
        </div>

        <div className="border-t border-brand-950/10 bg-white">
          <ol className="container-page grid gap-8 py-14 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="border-t-[3px] border-accent pt-5">
                <h2 className="text-lg font-extrabold tracking-[-0.02em] text-brand-950">
                  {index + 1}. <T>{step.title}</T>
                </h2>
                <p className="mt-1.5 max-w-xs text-sm leading-6 text-brand-950/70">
                  <T>{step.body}</T>
                </p>
              </li>
            ))}
          </ol>
        </div>
      </main>

      <footer className="border-t border-brand-950/10">
        <div className="container-page flex gap-5 py-7 text-xs leading-5">
          <Link href="/terms" className={footerLink}>
            <T>Terms</T>
          </Link>
          <a
            href={COMPANY.url}
            target="_blank"
            rel="noreferrer"
            className={footerLink}
          >
            <T values={{ company: COMPANY.shortName }}>{"By {company}"}</T>
          </a>
        </div>
      </footer>
    </div>
  );
}
