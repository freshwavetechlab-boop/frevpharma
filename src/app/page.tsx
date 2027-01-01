import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import Image from "next/image";
import {
  ArrowRight,
  Building2,
  Check,
  ExternalLink,
  Megaphone,
  Store,
} from "lucide-react";
import { SamplePreview } from "@/components/design/sample-preview";
import { T } from "@/components/providers/language-provider";
import { LanguageToggle } from "@/components/public/language-toggle";
import { Logo } from "@/components/ui/brand";
import { MovingBoard } from "@/components/ui/moving-board";
import { primaryButton, secondaryButton } from "@/components/ui/styles";
import { COMPANY } from "@/lib/constants";

const SUMMARY =
  "Websites for medical stores and hospital pharmacies in Uttar Pradesh, built around the UP FSDA order: licence, pharmacist and weekly medicine stock.";

export const metadata: Metadata = {
  title: { absolute: "FrevPharma · Dedicated pharmacy technology platform" },
  description: SUMMARY,
};

/** The UP government's press release about the order, 6 October 2026 (in Hindi). */
const PRESS_RELEASE =
  "https://information.up.gov.in/admin/UploadDocument/OtherPress/compressed_f3d52fa4-da44-44ed-a1ad-1d9c3cb8b0a9.pdf";

interface Post {
  label?: string;
  tone?: string;
  date: string;
  title: string;
  body: string;
  source?: string;
  url?: string;
}

const pressPages = ["/news/press-release-1.webp", "/news/press-release-2.webp"];

/** Real news pages shown inside a box. Only sites that allow it work here; others go in `news`. */
const livePages = [
  {
    title: "32 medical stores in Rampur get notices",
    source: "Amar Ujala",
    url: "https://www.amarujala.com/uttar-pradesh/rampur/notices-issued-to-32-medical-store-operators-for-failing-to-display-qr-codes-rampur-news-c-282-1-rmp1027-187533-2026-12-22",
  },
  {
    title: "34 medical stores in Amroha get notices",
    source: "Amar Ujala",
    url: "https://www.amarujala.com/uttar-pradesh/amroha/notices-issued-to-34-private-hospitals-for-failing-to-display-qr-codes-at-their-pharmacies-jpnagar-news-c-284-1-jpn1023-179118-2026-12-02",
  },
];

/** To add an update, put it first in `notifications` or `news` and add its Hindi to lib/hindi.ts. */
const notifications: Post[] = [
  {
    date: "1 November 2026",
    title: "The order comes into force",
    body: "Medical stores and hospital pharmacies in UP must have a public website and update their stock every week.",
  },
  {
    date: "1 October 2026",
    title: "FSDA Commissioner issues the order",
    body: "Circular FSDA/OC/2026-27/3208, as given in news reports.",
  },
];

/** Every fact below was read in the linked report. Newest first. */
const STATESMAN =
  "https://www.thestatesman.com/cities/lucknow/licences-of-nine-hospital-pharmacies-in-lucknow-suspended-by-upfsda-1503667859.html";
const news: Post[] = [
  {
    label: "Deadline",
    tone: "bg-brand-100 text-brand-800",
    date: "13 December 2026",
    title: "Hospital pharmacies told to comply by 31 December",
    body: "The drive covers all 75 districts. The state warned of strict action against those who don't comply.",
    source: "Medical Dialogues",
    url: "https://medicaldialogues.in/news/industry/pharma/up-directs-hospital-pharmacies-to-display-medicine-purchase-selling-prices-launches-statewide-drive-185260",
  },
  {
    label: "Licences suspended",
    tone: "bg-rose-100 text-rose-800",
    date: "27 November 2026",
    title: "9 hospital pharmacy licences suspended in Lucknow",
    body: "The pharmacies had not followed the 1 October order. Action was taken against 13 in the district.",
    source: "The Statesman",
    url: STATESMAN,
  },
];

const figures = [
  { value: "9", label: "pharmacy licences suspended in Lucknow", tone: "text-rose-700" },
  { value: "34", label: "medical stores sent notices in Amroha", tone: "text-amber-700" },
  { value: "495", label: "hospital pharmacies inspected", tone: "text-brand-600" },
  { value: "68", label: "districts covered by inspections", tone: "text-emerald-700" },
];

const retail = [
  { label: "Pharmacy name and address" },
  { label: "Drug licence number and holder's name" },
  { label: "Pharmacist's name and registration number" },
  { label: "Pharmacist's photo" },
  { label: "Medicine stock, updated every week" },
  { label: "Website address or QR code at the counter" },
];

const hospital = [
  { label: "Everything a medical store shows" },
  { label: "Manufacturer of each medicine" },
  { label: "Brand name and generic name" },
  { label: "Purchase price (PTR)" },
  { label: "Selling price (PTC)" },
];

const steps = [
  {
    title: "Design it",
    body: "Add your shop's name, colours and logo. No account needed.",
  },
  {
    title: "Make it yours",
    body: "Like the preview? Register and we email you your login.",
  },
  {
    title: "Run it yourself",
    body: "Log in and pay any time to activate your website. Add your licences, pharmacist and stock before or after.",
  },
];

const nav = [
  { label: "The order", href: "#order" },
  { label: "Latest news", href: "#news" },
  { label: "What to display", href: "#display" },
  { label: "How it works", href: "#steps" },
];

const heading =
  "text-balance text-2xl font-extrabold tracking-[-0.03em] text-brand-950 sm:text-[1.9rem]";
const footerLink =
  "font-bold text-brand-950/70 underline-offset-4 hover:text-brand-950 hover:underline";
const noticeLink =
  "inline-flex h-11 items-center justify-center gap-2 rounded-lg px-4 text-[13px] font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

function Checklist({ items }: { items: { label: string }[] }) {
  return (
    <ul className="mt-5 space-y-3">
      {items.map((item) => (
        <li key={item.label} className="flex gap-2.5 text-[15px] leading-6 text-brand-950/85">
          <Check className="mt-1 size-4 shrink-0 text-emerald-600" strokeWidth={3} />
          <span>
            <T>{item.label}</T>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** A box with a blue title bar whose contents scroll. */
function Board({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      aria-labelledby={id}
      className="flex h-[27rem] flex-col overflow-hidden rounded-lg border border-brand-950/10 bg-brand-50 shadow-soft"
    >
      <h3 id={id} className="shrink-0 bg-brand-600 px-5 py-3 text-center text-base font-bold text-white">
        <T>{title}</T>
      </h3>
      <div
        role="region"
        aria-labelledby={id}
        tabIndex={0}
        className="flex-1 overflow-y-auto [scrollbar-width:thin] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-500"
      >
        {children}
      </div>
    </section>
  );
}

/** A whole page in the news box. Anywhere on it opens the original. */
function Embed({
  title,
  source,
  url,
  children,
}: {
  title: string;
  source: string;
  url: string;
  children: ReactNode;
}) {
  return (
    <article className="relative border-b border-brand-950/10">
      <div className="sticky top-0 z-10 bg-brand-100 px-4 py-2.5">
        <h4 className="text-sm font-extrabold leading-snug text-brand-950">
          <T>{title}</T>
        </h4>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-brand-600 hover:underline"
        >
          {source}
          <ExternalLink className="size-3" />
        </a>
      </div>
      <a href={url} target="_blank" rel="noreferrer" tabIndex={-1} aria-hidden className="absolute inset-0" />
      {children}
    </article>
  );
}

function Posts({ items }: { items: Post[] }) {
  return (
    <ul className="divide-y divide-brand-950/10">
      {items.map((item) => (
        <li key={item.title} className={`relative px-5 py-4 ${item.url ? "transition hover:bg-white" : ""}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-brand-950/70">
              <T>{item.date}</T>
            </span>
            {item.label && (
              <span className={`rounded-md px-2 py-0.5 text-xs font-extrabold ${item.tone}`}>
                <T>{item.label}</T>
              </span>
            )}
          </div>
          <h4 className="mt-2 text-[15px] font-extrabold leading-snug text-brand-950">
            <T>{item.title}</T>
          </h4>
          <p className="mt-1 text-sm leading-6 text-brand-950/75">
            <T>{item.body}</T>
          </p>
          {item.url && (
            <a
              href={item.url}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-extrabold text-brand-600 after:absolute after:inset-0"
            >
              {item.source}
              <ExternalLink className="size-3.5" />
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col bg-paper-50">
      <header className="border-b border-brand-950/10 bg-white">
        <div className="container-page flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
          <Logo tagline />
          <nav className="hidden gap-6 text-[13px] lg:flex">
            {nav.map((item) => (
              <a key={item.href} href={item.href} className={footerLink}>
                <T>{item.label}</T>
              </a>
            ))}
          </nav>
          <div className="flex w-full items-center justify-between gap-2.5 sm:w-auto">
            <LanguageToggle />
            <Link href="/admin" className={secondaryButton}>
              <T>Login</T>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section id="order" aria-labelledby="order-title" className="bg-rose-800 text-white">
          <div className="container-page grid gap-x-10 gap-y-6 py-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="flex items-center gap-2 text-sm font-extrabold text-rose-100">
                <Megaphone className="size-5 shrink-0" />
                <T>Uttar Pradesh FSDA order</T>
              </p>
              <h2
                id="order-title"
                className="mt-2.5 max-w-3xl text-balance text-2xl font-extrabold leading-tight tracking-[-0.025em] sm:text-[1.9rem]"
              >
                <T>Every medical store and hospital pharmacy in UP must have a public website and update its medicine stock every week.</T>
              </h2>
              <p className="mt-3 text-sm leading-6 text-rose-50">
                <T>Issued by the FSDA Commissioner on 1 October 2026.</T>{" "}
                <T values={{ number: "FSDA/OC/2026-27/3208" }}>{"Circular {number}."}</T>
              </p>
            </div>
            <div className="rounded-lg bg-white px-6 py-5 text-rose-900 lg:text-center">
              <p className="text-sm font-bold">
                <T>In force since</T>
              </p>
              <p className="mt-0.5 whitespace-nowrap text-[1.7rem] font-extrabold leading-tight tracking-[-0.03em]">
                <T>1 November 2026</T>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 lg:col-span-2">
              <a
                href={PRESS_RELEASE}
                target="_blank"
                rel="noreferrer"
                lang="en"
                aria-label="Read the UP government press release about the order"
                className={`${noticeLink} bg-white text-rose-900 hover:bg-rose-50`}
              >
                Read
                <ExternalLink className="size-4" />
              </a>
              <a
                href={PRESS_RELEASE}
                target="_blank"
                rel="noreferrer"
                lang="hi"
                aria-label="पढ़ें: आदेश पर उत्तर प्रदेश सरकार की प्रेस विज्ञप्ति"
                className={`${noticeLink} border border-white/50 hover:bg-white/10`}
              >
                पढ़ें
                <ExternalLink className="size-4" />
              </a>
              <p className="text-[13px] leading-5 text-rose-100 lg:ml-2">
                <T>Opens the UP government press release of 6 October 2026. The circular number and order date are from news reports; ask your Drug Inspector for the signed order.</T>
              </p>
            </div>
          </div>
        </section>

        <div className="container-page grid items-center gap-12 py-14 lg:grid-cols-[0.95fr_1.05fr]">
          <div>
            <h1 className="text-balance text-[2.6rem] font-extrabold leading-[1.05] tracking-[-0.04em] text-brand-950 sm:text-[3.4rem]">
              <T>Make and design</T>{" "}
              <span className="text-brand-500">
                <T>your pharmacy website.</T>
              </span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-brand-950/70">
              <T>Publish your licence, registered pharmacist and weekly medicine stock, and print the QR code for your counter. In English and Hindi.</T>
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
          <SamplePreview />
        </div>

        <section id="news" aria-labelledby="news-title" className="border-y border-brand-950/10 bg-white">
          <div className="container-page py-14">
            <h2 id="news-title" className={`${heading} text-center`}>
              <T>Announcements and updates</T>
            </h2>
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <MovingBoard id="board-news" title="Latest news">
                {livePages.map((page) => (
                  <Embed key={page.url} {...page}>
                    {/* Tall enough for the story, so the box moves and not the page inside it. */}
                    <iframe
                      src={page.url}
                      title={`${page.source}: ${page.title}`}
                      loading="lazy"
                      tabIndex={-1}
                      scrolling="no"
                      referrerPolicy="strict-origin-when-cross-origin"
                      sandbox="allow-scripts allow-same-origin"
                      className="pointer-events-none block h-[60rem] w-full border-0 bg-white"
                    />
                  </Embed>
                ))}
                <Embed title="UP government press release" source="information.up.gov.in" url={PRESS_RELEASE}>
                  {/* Images, because phones don't show a PDF inside a page. */}
                  {pressPages.map((page, index) => (
                    <Image
                      key={page}
                      src={page}
                      alt={index === 0 ? "उत्तर प्रदेश सरकार की प्रेस विज्ञप्ति, 6 अक्टूबर 2026" : ""}
                      width={901}
                      height={1165}
                      unoptimized
                      className="h-auto w-full"
                    />
                  ))}
                </Embed>
                <Posts items={news} />
              </MovingBoard>
              <Board id="board-notifications" title="Notifications">
                <Posts items={notifications} />
              </Board>
              <Board id="board-figures" title="Key figures">
                <dl className="divide-y divide-brand-950/10">
                  {figures.map((item) => (
                    <div key={item.label} className="flex flex-col-reverse px-5 py-4">
                      <dt className="text-sm leading-5 text-brand-950/75">
                        <T>{item.label}</T>
                      </dt>
                      <dd className={`text-[2.1rem] font-extrabold leading-tight tracking-[-0.03em] ${item.tone}`}>
                        {item.value}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="border-t border-brand-950/10 px-5 py-4 text-xs leading-5 text-brand-950/70">
                  <T>Reported by The Statesman and Amar Ujala, 27 November to 2 December 2026.</T>
                </p>
              </Board>
            </div>
          </div>
        </section>

        <section id="display" className="container-page py-14">
          <h2 className={heading}>
            <T>What your website must show</T>
          </h2>
          <div className="mt-7 grid gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-brand-950/10 bg-white p-6">
              <h3 className="flex items-center gap-2.5 text-lg font-extrabold text-brand-950">
                <Store className="size-5 text-emerald-700" />
                <T>Medical store</T>
              </h3>
              <Checklist items={retail} />
            </div>
            <div className="rounded-2xl border border-brand-950/10 bg-white p-6">
              <h3 className="flex items-center gap-2.5 text-lg font-extrabold text-brand-950">
                <Building2 className="size-5 text-brand-600" />
                <T>Hospital pharmacy</T>
              </h3>
              <Checklist items={hospital} />
            </div>
          </div>
        </section>

        <section id="steps" className="border-t border-brand-950/10 bg-white">
          <div className="container-page py-14">
            <h2 className={heading}>
              <T>Get your website in 3 steps</T>
            </h2>
            <ol className="mt-8 grid gap-8 md:grid-cols-3">
              {steps.map((step, index) => (
                <li key={step.title} className="border-t-[3px] border-accent pt-5">
                  <h3 className="text-lg font-extrabold tracking-[-0.02em] text-brand-950">
                    {index + 1}. <T>{step.title}</T>
                  </h3>
                  <p className="mt-1.5 max-w-xs text-sm leading-6 text-brand-950/70">
                    <T>{step.body}</T>
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="bg-brand-800 text-white">
          <div className="container-page flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="max-w-xl text-balance text-2xl font-extrabold tracking-[-0.03em]">
              <T>The order is already in force. Get your pharmacy online today.</T>
            </h2>
            <Link href="/start" className={`${noticeLink} shrink-0 bg-white text-brand-900 hover:bg-brand-50`}>
              <T>Design your website</T>
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>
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
