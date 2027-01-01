import Link from "next/link";
import { T } from "@/components/providers/language-provider";
import { LanguageToggle } from "@/components/public/language-toggle";
import { Logo } from "@/components/ui/brand";
import { primaryButton } from "@/components/ui/styles";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-paper-50 px-5 py-12">
      <title>Page not found · FrevPharma</title>
      <div className="w-full max-w-lg rounded-3xl border border-brand-950/10 bg-white p-6 shadow-lift sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Logo />
          <LanguageToggle />
        </div>
        <h1 className="mt-7 text-2xl font-extrabold tracking-[-0.03em] text-brand-950">
          <T>Page not found</T>
        </h1>
        <p className="mt-2 text-sm leading-6 text-brand-950/70">
          <T>Check the address, or go back to the home page.</T>
        </p>
        <Link href="/" className={`${primaryButton} mt-6`}>
          <T>Go to home page</T>
        </Link>
      </div>
    </div>
  );
}
