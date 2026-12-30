import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SamplePreview } from "@/components/design/sample-preview";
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
    body: "Like the preview? Scan our QR code and send us the design.",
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
        <div className="container-page flex h-20 items-center justify-between gap-3">
          <Logo />
          <Link href="/admin/login" className={secondaryButton}>
            Owner login
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <div className="container-page grid items-center gap-12 py-14 lg:grid-cols-[0.95fr_1.05fr] lg:py-20">
          <div>
            <h1 className="text-balance text-[2.6rem] font-extrabold leading-[1.05] tracking-[-0.04em] text-brand-950 sm:text-[3.4rem]">
              Your pharmacy&apos;s website.{" "}
              <span className="text-brand-500">Design it now.</span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-brand-950/70">
              Show customers your licence, registered pharmacist and which
              medicines are in stock this week, in English and Hindi.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/start" className={primaryButton}>
                Design your website
                <ArrowRight className="size-4" />
              </Link>
              <Link href="/demo" className={secondaryButton}>
                See an example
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
                  {index + 1}. {step.title}
                </h2>
                <p className="mt-1.5 max-w-xs text-sm leading-6 text-brand-950/70">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </main>

      <footer className="border-t border-brand-950/10">
        <div className="container-page flex flex-col gap-4 py-7 text-xs leading-5 text-brand-950/65 md:flex-row md:justify-between">
          <p className="max-w-xl">
            Pharmacies publish their own details and are responsible for them.
            Medicines are not sold through these websites. FrevoPharma is not
            affiliated with FSDA or any government body.
          </p>
          <div className="flex shrink-0 gap-5">
            <Link href="/terms" className={footerLink}>
              Terms
            </Link>
            <a
              href={COMPANY.url}
              target="_blank"
              rel="noreferrer"
              className={footerLink}
            >
              By {COMPANY.shortName}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
