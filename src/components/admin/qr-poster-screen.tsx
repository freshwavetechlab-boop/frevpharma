"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileImage,
  Info,
  Link2,
  Printer,
  QrCode,
  ScanLine,
  Smartphone,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Spinner } from "@/components/ui/loader";
import { useQrDataUrl } from "@/components/ui/qr-code";
import type { Pharmacy } from "@/lib/types";
import { cn, getFullAddress, getPharmacyUrl } from "@/lib/utils";

const BRAND_NAME = "FrevoPharma";
const CANVAS_WIDTH = 1200;
const CANVAS_HEIGHT = 1600;
const INTER = '"Inter Variable", "Segoe UI", sans-serif';
const DEVANAGARI = '"Noto Sans Devanagari Variable", "Inter Variable", sans-serif';

function isLocalAddress(url: string) {
  try {
    const host = new URL(url).hostname;
    return (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host.endsWith(".local")
    );
  } catch {
    return false;
  }
}

function displayUrl(url: string) {
  return url.replace(/^https?:\/\//, "");
}

export function QrPosterScreen() {
  const { pharmacy } = useApp();
  if (!pharmacy) return null;
  return <QrPoster key={pharmacy.id} pharmacy={pharmacy} />;
}

function QrPoster({ pharmacy }: { pharmacy: Pharmacy }) {
  const { toast } = useToast();
  const [siteUrl, setSiteUrl] = useState("");
  const [posterQr, setPosterQr] = useState("");
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const linkRef = useRef<HTMLParagraphElement>(null);

  const qrDataUrl = useQrDataUrl(siteUrl, { width: 960 });

  useEffect(() => {
    const timer = window.setTimeout(() => setSiteUrl(getPharmacyUrl(pharmacy.slug)), 0);
    return () => window.clearTimeout(timer);
  }, [pharmacy.slug]);

  useEffect(() => {
    if (!qrDataUrl) return;
    const timer = window.setTimeout(() => setPosterQr(qrDataUrl), 0);
    return () => window.clearTimeout(timer);
  }, [qrDataUrl]);

  const publicUrl = siteUrl;
  const localOnly = isLocalAddress(siteUrl);

  const copyLink = async () => {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
      toast({
        title: "Public link copied",
        description: publicUrl,
        variant: "success",
      });
    } catch {
      const node = linkRef.current;
      if (node) {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(node);
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
      toast({
        title: "Couldn't copy the link",
        description: node
          ? "The link is selected — press Ctrl+C (or ⌘C) to copy it."
          : "Select the link on this page and copy it manually.",
        variant: "error",
      });
    }
  };

  const handleDownload = async () => {
    if (!siteUrl) return;
    setDownloading(true);
    try {
      const dataUrl = await buildPosterPng(pharmacy, siteUrl);
      const slug =
        pharmacy.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 40) || "pharmacy";
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `frevopharma-qr-${slug}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast({
        title: "Poster downloaded",
        description: "The PNG is ready to print or share on WhatsApp.",
        variant: "success",
      });
    } catch (downloadError) {
      toast({
        title: "Couldn't create the poster",
        description:
          downloadError instanceof Error
            ? downloadError.message
            : "Please try again.",
        variant: "error",
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="animate-fade-up">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-brand-600">
            Counter display
          </p>
          <h1 className="mt-2 text-[2rem] font-extrabold leading-none tracking-[-0.04em] text-brand-950 sm:text-[2.35rem]">
            QR poster
          </h1>
          <p className="mt-2.5 max-w-xl text-[13.5px] leading-6 text-brand-950/55">
            Put this poster at your billing counter. Customers scan it to open
            your public page with your licence, pharmacist and weekly medicine
            stock.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={() => window.print()}
            disabled={!posterQr}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-brand-950/10 bg-white px-4.5 text-[13px] font-extrabold text-brand-900 shadow-sm transition hover:border-brand-700/20 disabled:cursor-wait disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            <Printer className="size-4 text-brand-600" />
            Print poster
          </button>
          <button
            type="button"
            onClick={() => {
              void handleDownload();
            }}
            disabled={!posterQr || downloading}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-brand-800 px-5 text-[13px] font-extrabold text-white shadow-[0_16px_30px_-16px_rgba(16,28,70,0.75)] transition hover:bg-brand-900 disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            {downloading ? (
              <Spinner className="size-4" />
            ) : (
              <Download className="size-4" />
            )}
            {downloading ? "Creating PNG…" : "Download PNG"}
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1fr)_370px]">
        <section className="relative overflow-hidden rounded-3xl border border-brand-950/8 bg-[#efe8d9] p-4 shadow-soft sm:p-8 lg:p-10">
          <div
            aria-hidden="true"
            className="bg-dot-grid pointer-events-none absolute inset-0 opacity-55"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-28 size-72 rounded-full bg-brand-200/50 blur-3xl"
          />
          <div className="relative flex flex-col items-center">
            <div className="mb-4 flex items-center gap-2 rounded-full bg-white/70 px-3 py-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.13em] text-brand-800 ring-1 ring-inset ring-brand-950/6 backdrop-blur-sm">
              <ScanLine className="size-3.5" />
              Poster preview · A4 portrait
            </div>

            <PosterPreview
              pharmacy={pharmacy}
              qrDataUrl={posterQr}
              scanTarget={displayUrl(siteUrl) || "Loading address…"}
            />

            <p className="mt-4 max-w-md text-center text-[11.5px] leading-5 text-brand-950/45">
              The printed poster fills an A4 sheet with a 10 mm margin. The PNG
              download is 1200 × 1600 px, ready for WhatsApp or a local print
              shop.
            </p>
          </div>
        </section>

        <aside className="space-y-5">
          <section className="rounded-3xl border border-brand-950/8 bg-white p-5 shadow-soft sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700">
                <Link2 className="size-5" />
              </span>
              <div>
                <h2 className="text-[16px] font-extrabold tracking-[-0.02em] text-brand-950">
                  Your public link
                </h2>
                <p className="mt-0.5 text-[12px] leading-5 text-brand-950/50">
                  The QR code opens this address.
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-brand-950/8 bg-paper-50 p-3.5">
              <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-brand-950/40">
                <QrCode className="size-3.5" />
                Page address
              </p>
              <p
                ref={linkRef}
                className="mt-1.5 select-all break-all text-[13px] font-extrabold leading-5 text-brand-800"
              >
                {publicUrl ? displayUrl(publicUrl) : "Loading address…"}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void copyLink();
                  }}
                  disabled={!publicUrl}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-brand-950/10 bg-white px-3 text-[11.5px] font-extrabold text-brand-900 shadow-sm transition hover:border-brand-700/25 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-brand-500"
                >
                  {copied ? (
                    <Check className="size-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="size-3.5 text-brand-600" />
                  )}
                  {copied ? "Copied" : "Copy link"}
                </button>
                <Link
                  href={`/${pharmacy.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-brand-950/10 bg-white px-3 text-[11.5px] font-extrabold text-brand-900 shadow-sm transition hover:border-brand-700/25 focus-visible:outline-2 focus-visible:outline-brand-500"
                >
                  <ExternalLink className="size-3.5 text-brand-600" />
                  Open page
                </Link>
              </div>
            </div>

            {!pharmacy.isPublished ? (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-600/15 bg-amber-50/70 px-3.5 py-3 text-[11.5px] font-semibold leading-5 text-amber-900">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <p>
                  Your public page is hidden, so this QR will show an
                  unavailable message.{" "}
                  <Link
                    href="/admin/profile"
                    className="font-extrabold underline underline-offset-2"
                  >
                    Publish it in Pharmacy profile
                  </Link>{" "}
                  before printing.
                </p>
              </div>
            ) : null}

            {localOnly ? (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-600/15 bg-amber-50/70 px-3.5 py-3 text-[11.5px] font-semibold leading-5 text-amber-900">
                <Smartphone className="mt-0.5 size-4 shrink-0" />
                <p>
                  This QR currently points to a local address, which only works
                  on this computer. Deploy the app and set{" "}
                  <code className="rounded bg-white/70 px-1 py-0.5 text-[10.5px] font-bold ring-1 ring-inset ring-amber-600/10">
                    NEXT_PUBLIC_SITE_URL
                  </code>{" "}
                  before printing posters for customers.
                </p>
              </div>
            ) : null}
          </section>

          <section className="rounded-3xl border border-brand-950/8 bg-white p-5 shadow-soft sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-amber-50 text-amber-700">
                <FileImage className="size-5" />
              </span>
              <div>
                <h2 className="text-[16px] font-extrabold tracking-[-0.02em] text-brand-950">
                  How to use it
                </h2>
                <p className="mt-0.5 text-[12px] leading-5 text-brand-950/50">
                  A few simple steps for the counter.
                </p>
              </div>
            </div>

            <ol className="mt-5 space-y-4">
              {[
                {
                  title: "Print on A4 paper",
                  body: "Use “Print poster” for a full-page A4 sheet, or download the PNG and print it at any size.",
                },
                {
                  title: "Place it where customers pay",
                  body: "A spot beside the billing counter or on the shop window works well.",
                },
                {
                  title: "Keep stock updated weekly",
                  body: "The QR never changes. Update your stock list every week so the page stays useful.",
                },
              ].map((step, index) => (
                <li key={step.title} className="flex items-start gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-xl bg-brand-50 text-[11px] font-extrabold text-brand-700">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-[13px] font-extrabold text-brand-950">
                      {step.title}
                    </p>
                    <p className="mt-0.5 text-[11.5px] leading-5 text-brand-950/50">
                      {step.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <div className="flex items-start gap-2.5 rounded-2xl border border-brand-950/8 bg-white/70 px-4 py-3.5 text-[11.5px] leading-5 text-brand-950/50">
            <Info className="mt-0.5 size-4 shrink-0 text-brand-600" />
            <p>
              The poster is an information aid only. It invites customers to
              check your licence, pharmacist and stock list — it does not sell
              medicines online.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function PosterPreview({
  pharmacy,
  qrDataUrl,
  scanTarget,
}: {
  pharmacy: Pharmacy;
  qrDataUrl: string;
  scanTarget: string;
}) {
  return (
    <div
      id="qr-poster-print"
      style={{ containerType: "inline-size" }}
      className="relative aspect-[3/4] w-full max-w-[560px] overflow-hidden rounded-3xl bg-paper-50 text-brand-950 shadow-lift ring-1 ring-brand-950/10"
    >
      {/* Navy header */}
      <div className="absolute inset-x-0 top-0 h-[32.5%] overflow-hidden bg-brand-950 text-white">
        <div
          aria-hidden="true"
          className="absolute -right-[16%] -top-[24%] size-[46%] rounded-full bg-brand-600/40 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-[40%] left-[10%] size-[34%] rounded-full bg-brand-700/50 blur-2xl"
        />

        <div className="absolute inset-x-[7%] top-[4.75%] flex items-center justify-between gap-[3%]">
          <div className="flex items-center gap-[2.2%]">
            <LogoMark />
            <span className="text-[3.3cqw] font-extrabold leading-none tracking-[-0.03em]">
              {BRAND_NAME}
            </span>
          </div>
          {pharmacy.isDemo ? (
            <span className="rounded-full bg-amber-400/15 px-[2.2cqw] py-[1.2cqw] text-[1.5cqw] font-extrabold uppercase leading-none tracking-[0.11em] text-amber-200 ring-1 ring-inset ring-amber-300/25">
              Demo · Sample data
            </span>
          ) : (
            <span className="rounded-full bg-white/[0.08] px-[2.2cqw] py-[1.2cqw] text-[1.5cqw] font-extrabold uppercase leading-none tracking-[0.11em] text-brand-100 ring-1 ring-inset ring-white/15">
              Public information
            </span>
          )}
        </div>

        <div className="absolute inset-x-[7%] top-[12.4%]">
          <p className="text-[6.35cqw] font-extrabold leading-[1.04] tracking-[-0.04em] text-white">
            Check medicine
            <br />
            availability.
          </p>
          <p className="mt-[2.4cqw] text-[2.25cqw] font-semibold leading-[1.4] text-brand-200/85">
            Weekly stock · Drug licence · Registered pharmacist
          </p>
        </div>
      </div>

      {/* QR card */}
      <div className="absolute left-1/2 top-[29.25%] flex aspect-[600/622] w-[50%] -translate-x-1/2 items-center justify-center rounded-[7.2%] bg-white p-[5.2%] shadow-[0_2.2cqw_6cqw_-2.4cqw_rgba(11,20,51,0.4)] ring-1 ring-brand-950/5">
        {qrDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={qrDataUrl}
            alt={`QR code for ${pharmacy.name}`}
            className="size-full rounded-[3%] object-contain"
          />
        ) : (
          <div className="grid size-full place-items-center rounded-[4%] bg-paper-50 text-brand-950/20">
            <QrCode className="size-[35%]" strokeWidth={1.3} />
          </div>
        )}
      </div>

      {/* Store identity */}
      <div className="absolute inset-x-[6%] top-[69.9%] text-center">
        <p className="truncate text-[4.1cqw] font-extrabold leading-[1.15] tracking-[-0.035em] text-brand-950">
          {pharmacy.name}
        </p>
      </div>
      <p className="absolute inset-x-[6%] top-[73.7%] line-clamp-3 text-center text-[2.1cqw] font-semibold leading-[1.45] text-brand-950/60">
        {getFullAddress(pharmacy)}
        {pharmacy.phone ? ` · ${pharmacy.phone}` : ""}
      </p>

      <div className="absolute inset-x-[10%] top-[83.4%] h-px bg-brand-950/10" />

      <p className="absolute inset-x-[6%] top-[85%] text-center text-[2.55cqw] font-extrabold leading-[1.25] tracking-[-0.015em] text-brand-950">
        Scan to see the weekly medicine stock list.
      </p>
      <p className="absolute inset-x-[6%] top-[88.7%] text-center text-[2.15cqw] font-semibold leading-[1.35] text-brand-800">
        साप्ताहिक दवा स्टॉक देखने के लिए स्कैन करें।
      </p>
      <p className="absolute inset-x-[6%] top-[90.6%] truncate text-center text-[1.75cqw] font-bold tracking-[0.01em] text-brand-950/40">
        {scanTarget}
      </p>

      {/* Footer */}
      <div
        className={cn(
          "absolute inset-x-0 bottom-0 flex flex-col items-center justify-center bg-brand-950 px-[6%] text-center text-white",
          pharmacy.isDemo ? "h-[6.5%]" : "h-[4.75%]",
        )}
      >
        <p className="text-[1.85cqw] font-bold leading-[1.3] text-white/90">
          For information only · Medicines are not sold online
        </p>
        {pharmacy.isDemo ? (
          <p className="mt-[0.5cqw] text-[1.5cqw] font-semibold leading-[1.3] text-amber-200/85">
            Demo listing — licence, pharmacist and stock are sample data
          </p>
        ) : null}
      </div>
    </div>
  );
}

function LogoMark() {
  return (
    <span className="grid aspect-square w-[5.67cqw] shrink-0 place-items-center rounded-[1.6cqw] bg-brand-500 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)]">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-[62%] text-white"
        fill="none"
      >
        <path
          d="M9.4 3.5h5.2v5.9h5.9v5.2h-5.9v5.9H9.4v-5.9H3.5V9.4h5.9V3.5Z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth || !current) {
      current = next;
      continue;
    }
    lines.push(current);
    current = word;
    if (lines.length === maxLines) break;
  }

  if (lines.length < maxLines && current) lines.push(current);

  if (lines.length === maxLines) {
    const consumed = lines.join(" ").split(/\s+/).length;
    const remaining = words.length > consumed;
    if (remaining) {
      let last = lines[maxLines - 1];
      while (
        last.length > 1 &&
        ctx.measureText(`${last}…`).width > maxWidth
      ) {
        last = last.slice(0, -1).trimEnd();
      }
      lines[maxLines - 1] = `${last}…`;
    }
  }

  return lines;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not draw the QR code."));
    image.src = src;
  });
}

async function buildPosterPng(pharmacy: Pharmacy, siteUrl: string) {
  const W = CANVAS_WIDTH;
  const H = CANVAS_HEIGHT;

  if (typeof document !== "undefined" && "fonts" in document) {
    try {
      await Promise.all([
        document.fonts.load(`800 76px ${INTER}`),
        document.fonts.load(`600 28px ${INTER}`),
        document.fonts.load(`600 27px ${DEVANAGARI}`),
        document.fonts.ready,
      ]);
    } catch {
      // Fall back to system fonts if the web fonts are unavailable.
    }
  }

  const qrSource = await QRCode.toDataURL(siteUrl, {
    width: 960,
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: "#0b1433", light: "#ffffff" },
  });
  const qrImage = await loadImage(qrSource);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser could not create the poster image.");

  // Background
  ctx.fillStyle = "#f7f8fa";
  ctx.fillRect(0, 0, W, H);

  // Navy header
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, 520);
  ctx.clip();

  ctx.fillStyle = "#0b1433";
  ctx.fillRect(0, 0, W, 520);

  const headerGlow = ctx.createRadialGradient(1080, 20, 20, 1080, 20, 310);
  headerGlow.addColorStop(0, "rgba(49, 87, 213, 0.48)");
  headerGlow.addColorStop(1, "rgba(49, 87, 213, 0)");
  ctx.fillStyle = headerGlow;
  ctx.fillRect(650, 0, 550, 520);

  const lowerGlow = ctx.createRadialGradient(240, 520, 10, 240, 520, 250);
  lowerGlow.addColorStop(0, "rgba(34, 60, 151, 0.75)");
  lowerGlow.addColorStop(1, "rgba(34, 60, 151, 0)");
  ctx.fillStyle = lowerGlow;
  ctx.fillRect(0, 280, 560, 260);
  ctx.restore();

  // Brand row
  roundRect(ctx, 84, 76, 68, 68, 19);
  ctx.fillStyle = "#3157d5";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  roundRect(ctx, 111, 94, 14, 32, 4);
  ctx.fill();
  roundRect(ctx, 102, 103, 32, 14, 4);
  ctx.fill();

  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = `800 40px ${INTER}`;
  ctx.fillStyle = "#ffffff";
  ctx.fillText(BRAND_NAME, 172, 112);

  // Header badge
  const badgeText = pharmacy.isDemo
    ? "DEMO · SAMPLE DATA"
    : "PUBLIC INFORMATION";
  ctx.font = `800 19px ${INTER}`;
  const badgeWidth = ctx.measureText(badgeText).width + 52;
  const badgeX = W - 84 - badgeWidth;
  roundRect(ctx, badgeX, 83, badgeWidth, 48, 24);
  ctx.fillStyle = pharmacy.isDemo
    ? "rgba(251, 191, 36, 0.16)"
    : "rgba(255, 255, 255, 0.08)";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = pharmacy.isDemo
    ? "rgba(252, 211, 77, 0.34)"
    : "rgba(255, 255, 255, 0.16)";
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = pharmacy.isDemo ? "#fde68a" : "#e2e8fb";
  ctx.font = `800 18px ${INTER}`;
  ctx.fillText(badgeText, badgeX + badgeWidth / 2, 108);

  // Headline
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 76px ${INTER}`;
  ctx.fillText("Check medicine", 84, 262);
  ctx.fillText("availability.", 84, 344);

  ctx.fillStyle = "rgba(197, 209, 246, 0.88)";
  ctx.font = `600 27px ${INTER}`;
  ctx.fillText(
    "Weekly stock · Drug licence · Registered pharmacist",
    84,
    430,
  );

  // QR card
  const cardX = 300;
  const cardY = 468;
  const cardW = 600;
  const cardH = 622;

  ctx.save();
  ctx.shadowColor = "rgba(11, 20, 51, 0.32)";
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 28;
  roundRect(ctx, cardX, cardY, cardW, cardH, 46);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(11, 20, 51, 0.06)";
  roundRect(ctx, cardX, cardY, cardW, cardH, 46);
  ctx.stroke();

  const qrSize = 474;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    qrImage,
    cardX + (cardW - qrSize) / 2,
    cardY + (cardH - qrSize) / 2,
    qrSize,
    qrSize,
  );

  // Store name — shrink to fit on one line
  ctx.textAlign = "center";
  ctx.fillStyle = "#0b1433";
  let nameSize = 50;
  do {
    ctx.font = `800 ${nameSize}px ${INTER}`;
    if (ctx.measureText(pharmacy.name).width <= 1020) break;
    nameSize -= 2;
  } while (nameSize > 30);
  ctx.fillText(pharmacy.name, W / 2, 1174);

  // Address and phone
  const address = `${getFullAddress(pharmacy)}${
    pharmacy.phone ? ` · ${pharmacy.phone}` : ""
  }`;
  ctx.font = `600 27px ${INTER}`;
  let addressLines = wrapCanvasText(ctx, address, 1020, 3);
  let addressLineHeight = 37;
  if (ctx.measureText(address).width > 1020 * 3) {
    ctx.font = `600 24px ${INTER}`;
    addressLines = wrapCanvasText(ctx, address, 1040, 3);
    addressLineHeight = 33;
  }
  ctx.fillStyle = "rgba(11, 20, 51, 0.6)";
  addressLines.forEach((line, index) => {
    ctx.fillText(line, W / 2, 1222 + index * addressLineHeight);
  });

  // Divider
  ctx.strokeStyle = "rgba(11, 20, 51, 0.1)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(120, 1338);
  ctx.lineTo(1080, 1338);
  ctx.stroke();

  // Bilingual scan line
  ctx.fillStyle = "#0b1433";
  ctx.font = `800 31px ${INTER}`;
  ctx.fillText("Scan to see the weekly medicine stock list.", W / 2, 1386);

  ctx.fillStyle = "#101c46";
  ctx.font = `600 27px ${DEVANAGARI}`;
  ctx.fillText(
    "साप्ताहिक दवा स्टॉक देखने के लिए स्कैन करें।",
    W / 2,
    1432,
  );

  // URL
  ctx.fillStyle = "rgba(11, 20, 51, 0.42)";
  ctx.font = `700 22px ${INTER}`;
  ctx.fillText(displayUrl(siteUrl), W / 2, 1474);

  // Footer
  const footerHeight = pharmacy.isDemo ? 104 : 76;
  const footerY = H - footerHeight;
  ctx.fillStyle = "#0b1433";
  ctx.fillRect(0, footerY, W, footerHeight);

  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  ctx.font = `700 23px ${INTER}`;
  ctx.fillText(
    "For information only · Medicines are not sold online",
    W / 2,
    footerY + (pharmacy.isDemo ? 42 : 46),
  );

  if (pharmacy.isDemo) {
    ctx.fillStyle = "rgba(253, 230, 138, 0.86)";
    ctx.font = `600 20px ${INTER}`;
    ctx.fillText(
      "Demo listing — licence, pharmacist and stock are sample data",
      W / 2,
      footerY + 77,
    );
  }

  return canvas.toDataURL("image/png");
}
