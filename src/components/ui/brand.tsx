import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { T } from "@/components/providers/language-provider";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" className="size-[21px]" fill="none">
        <path
          d="M9.4 3.2h5.2v6.2h6.2v5.2h-6.2v6.2H9.4v-6.2H3.2V9.4h6.2V3.2Z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
      <span className="absolute right-[7px] top-[7px] size-1.5 rounded-full bg-accent ring-2 ring-brand-700" />
    </span>
  );
}

/** A visible way back, for pages where only the logo led home. */
export function BackLink({
  href = "/",
  children,
}: {
  href?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 text-[13px] font-extrabold text-brand-700 underline underline-offset-2"
    >
      <ArrowLeft className="size-4" />
      {children}
    </Link>
  );
}

export function Logo({
  inverted = false,
  href = "/",
  className,
  markClassName,
  tagline = false,
  markOnly = false,
}: {
  inverted?: boolean;
  href?: string;
  className?: string;
  markClassName?: string;
  tagline?: boolean;
  markOnly?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500",
        className,
      )}
      aria-label="FrevPharma home"
    >
      <BrandMark
        className={cn(
          inverted && "bg-white/10 ring-1 ring-inset ring-white/15",
          markClassName,
        )}
      />
      <span
        className={cn(
          "text-[19px] font-extrabold leading-tight tracking-[-0.03em]",
          inverted ? "text-white" : "text-brand-950",
          markOnly && "hidden",
        )}
      >
        Frev<span className={inverted ? "text-brand-300" : "text-brand-600"}>Pharma</span>
        {tagline ? (
          <span className="block text-[11.5px] font-semibold tracking-normal text-brand-950/70">
            <T>Dedicated pharmacy technology platform</T>
          </span>
        ) : null}
      </span>
    </Link>
  );
}
