"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import {
  AlertCircle,
  ExternalLink,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Palette,
  Pill,
  QrCode,
  RefreshCw,
  RotateCcw,
  Store,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Logo } from "@/components/ui/brand";
import { Spinner, FullPageLoader } from "@/components/ui/loader";
import { Modal } from "@/components/ui/modal";
import { primaryButton, secondaryButton } from "@/components/ui/styles";
import { COMPANY } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { LoginScreen } from "./login-screen";
import { SetupScreen } from "./setup-screen";

const navItems = [
  { path: "", label: "Overview", short: "Home", icon: LayoutDashboard },
  { path: "/stock", label: "Medicine stock", short: "Stock", icon: Pill },
  { path: "/records", label: "Licences & photos", short: "Photos", icon: FolderOpen },
  { path: "/design", label: "Website design", short: "Design", icon: Palette },
  { path: "/profile", label: "Pharmacy profile", short: "Profile", icon: Store },
  { path: "/qr", label: "QR poster", short: "QR", icon: QrCode },
];

/**
 * The dashboard of the site in the address, or of the owner's own site on
 * /admin. This only decides what to show: row level security is what stops an
 * owner from reading or changing another site.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const {
    mode,
    ready,
    user,
    pharmacy,
    loadingPharmacy,
    error,
    signOut,
    resetDemo,
    refresh,
  } = useApp();
  const pathname = usePathname();
  const slug = useParams<{ slug?: string }>().slug?.toLowerCase();
  const router = useRouter();
  const { toast } = useToast();

  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (ready && user && pharmacy && !slug) {
      router.replace(`/${pharmacy.slug}/admin`);
    }
  }, [pharmacy, ready, router, slug, user]);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      await resetDemo();
      setResetOpen(false);
      toast({
        title: "Demo data restored",
        description: "The sample pharmacy profile and stock are back to default.",
        variant: "success",
      });
    } catch (resetError) {
      toast({
        title: "Could not reset demo data",
        description:
          resetError instanceof Error
            ? resetError.message
            : "Please try again.",
        variant: "error",
      });
    } finally {
      setResetting(false);
    }
  };

  if (!ready) return <FullPageLoader label="Checking your session…" />;
  if (!user) return <LoginScreen next={null} />;

  if (!pharmacy) {
    if (loadingPharmacy) {
      return <FullPageLoader label="Loading your pharmacy…" />;
    }

    if (!error) {
      return (
        <SetupScreen
          onSignOut={() => {
            void handleSignOut();
          }}
        />
      );
    }

    return (
      <div className="grid min-h-dvh place-items-center bg-paper-50 px-5 py-12">
        <div className="w-full max-w-md rounded-3xl border border-brand-950/8 bg-white p-7 text-center shadow-lift sm:p-9">
          <div className="flex justify-center">
            <Logo />
          </div>
          <span className="mx-auto mt-8 grid size-14 place-items-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertCircle className="size-6" />
          </span>
          <h1 className="mt-5 text-xl font-extrabold tracking-[-0.025em] text-brand-950">
            We couldn&apos;t load your pharmacy
          </h1>
          <p className="mt-2 break-words text-[13px] leading-6 text-brand-950/55">
            {error}
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                void refresh().catch(() => undefined);
              }}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-brand-800 px-5 text-sm font-extrabold text-white transition hover:bg-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            >
              <RefreshCw className="size-4" />
              Try again
            </button>
            <button
              type="button"
              onClick={() => {
                void handleSignOut();
              }}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-brand-950/10 bg-paper-50 px-5 text-sm font-extrabold text-brand-900 transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const base = `/${pharmacy.slug}/admin`;

  if (!slug) return <FullPageLoader label="Opening your dashboard…" />;

  if (slug !== pharmacy.slug) {
    return (
      <div className="grid min-h-dvh place-items-center bg-paper-50 px-5 py-12">
        <div className="w-full max-w-lg rounded-3xl border border-brand-950/10 bg-white p-6 shadow-lift sm:p-8">
          <Logo />
          <h1 className="mt-7 text-2xl font-extrabold tracking-[-0.03em] text-brand-950">
            This isn&apos;t your website
          </h1>
          <p className="mt-2 break-words text-sm leading-6 text-brand-950/70">
            You are logged in as{" "}
            <strong className="text-brand-950">{user.email}</strong>, which can
            only manage <strong className="text-brand-950">/{pharmacy.slug}</strong>.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href={base} className={primaryButton}>
              Open my dashboard
            </Link>
            <button
              type="button"
              onClick={() => {
                void handleSignOut();
              }}
              disabled={signingOut}
              className={secondaryButton}
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const initial = (user.email[0] ?? "O").toUpperCase();

  return (
    <div className="min-h-dvh bg-paper-50">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[268px] flex-col overflow-y-auto overflow-x-hidden bg-brand-950 px-4 pb-5 pt-6 text-white lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-brand-600/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="bg-dot-grid pointer-events-none absolute inset-0 opacity-[0.08] [mask-image:linear-gradient(to_bottom,black,transparent_70%)]"
        />

        <div className="relative px-2">
          <Logo inverted />
        </div>

        {mode === "demo" ? (
          <div className="relative mx-1 mt-5 flex items-center gap-2 rounded-xl bg-amber-400/10 px-3 py-2 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-amber-200 ring-1 ring-inset ring-amber-300/15">
            <span className="size-1.5 rounded-full bg-amber-400" />
            Demo mode · browser only
          </div>
        ) : null}

        <nav className="relative mt-7" aria-label="Dashboard">
          <p className="px-3 pb-2.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-white/30">
            Workspace
          </p>
          <ul className="space-y-1">
            {navItems.map((item) => {
              const href = `${base}${item.path}`;
              const active = pathname === href;
              const Icon = item.icon;
              return (
                <li key={item.path}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[13.5px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400",
                      active
                        ? "bg-white/[0.11] text-white shadow-sm ring-1 ring-inset ring-white/10"
                        : "text-white/55 hover:bg-white/[0.06] hover:text-white",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-8 place-items-center rounded-xl transition",
                        active
                          ? "bg-brand-500/30 text-brand-100"
                          : "text-white/45",
                      )}
                    >
                      <Icon className="size-[17px]" />
                    </span>
                    {item.label}
                    {active ? (
                      <span className="ml-auto size-1.5 rounded-full bg-amber-300" />
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="relative mt-auto space-y-3 pt-8">
          <Link
            href={`/${pharmacy.slug}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-[12.5px] font-bold text-white/70 transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
          >
            <ExternalLink className="size-4" />
            View public page
            <span className="ml-auto rounded-md bg-white/10 px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-white/45">
              {pharmacy.paused ? "Paused" : pharmacy.isPublished ? "Live" : "Hidden"}
            </span>
          </Link>

          {mode === "demo" ? (
            <button
              type="button"
              onClick={() => setResetOpen(true)}
              className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2 text-[12.5px] font-bold text-white/45 transition hover:bg-white/[0.06] hover:text-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
            >
              <RotateCcw className="size-4" />
              Reset demo data
            </button>
          ) : null}

          <div className="rounded-2xl bg-white/[0.06] p-3 ring-1 ring-inset ring-white/10">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-500/30 text-xs font-extrabold text-brand-100">
                {initial}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-white">
                  {user.email}
                </p>
                <p className="mt-0.5 text-[10.5px] text-white/40">
                  Pharmacy owner
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                void handleSignOut();
              }}
              disabled={signingOut}
              className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-xl bg-white/[0.06] text-[11.5px] font-extrabold text-white/70 transition hover:bg-white/10 hover:text-white disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-brand-400"
            >
              {signingOut ? (
                <Spinner className="size-3.5" />
              ) : (
                <LogOut className="size-3.5" />
              )}
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 border-b border-brand-950/8 bg-paper-50/90 backdrop-blur-xl lg:hidden">
        <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Logo />
            {mode === "demo" ? (
              <span className="rounded-full bg-amber-50 px-2 py-1 text-[9.5px] font-extrabold uppercase tracking-[0.12em] text-amber-800 ring-1 ring-inset ring-amber-600/15">
                Demo
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-1.5">
            {mode === "demo" ? (
              <button
                type="button"
                onClick={() => setResetOpen(true)}
                aria-label="Reset demo data"
                title="Reset demo data"
                className="grid size-9 place-items-center rounded-xl border border-brand-950/10 bg-white/70 text-brand-900 shadow-sm transition hover:bg-white focus-visible:outline-2 focus-visible:outline-brand-500"
              >
                <RotateCcw className="size-4" />
              </button>
            ) : null}
            <Link
              href={`/${pharmacy.slug}`}
              target="_blank"
              rel="noreferrer"
              aria-label="View public page"
              className="grid size-9 place-items-center rounded-xl border border-brand-950/10 bg-white/70 text-brand-900 shadow-sm transition hover:bg-white focus-visible:outline-2 focus-visible:outline-brand-500"
            >
              <ExternalLink className="size-4" />
            </Link>
            <button
              type="button"
              onClick={() => {
                void handleSignOut();
              }}
              disabled={signingOut}
              aria-label="Sign out"
              className="grid size-9 place-items-center rounded-xl border border-brand-950/10 bg-white/70 text-brand-900 shadow-sm transition hover:bg-white disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-brand-500"
            >
              {signingOut ? (
                <Spinner className="size-4" />
              ) : (
                <LogOut className="size-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="lg:pl-[268px]">
        <main className="mx-auto w-full max-w-[1200px] px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-9">
          {pharmacy.paused ? (
            <p
              role="status"
              className="mb-6 rounded-lg bg-rose-50 px-4 py-3 text-[13px] font-semibold leading-5 text-rose-800"
            >
              Your website is paused, so visitors can&apos;t see it. Your data is
              safe.{" "}
              <a
                href={`https://wa.me/${COMPANY.whatsapp}`}
                target="_blank"
                rel="noreferrer"
                className="font-extrabold underline underline-offset-2"
              >
                Message us
              </a>{" "}
              to bring it back.
            </p>
          ) : null}
          {children}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        aria-label="Dashboard"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-brand-950/8 bg-white/95 px-2 shadow-[0_-12px_30px_-20px_rgba(16,28,70,0.35)] backdrop-blur-xl lg:hidden"
      >
        <ul className="safe-bottom grid grid-cols-6">
          {navItems.map((item) => {
            const href = `${base}${item.path}`;
              const active = pathname === href;
            const Icon = item.icon;
            return (
              <li key={item.path}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "mx-0.5 my-1.5 flex flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[10px] font-extrabold leading-none transition focus-visible:outline-2 focus-visible:outline-brand-500",
                    active
                      ? "bg-brand-800 text-white shadow-sm"
                      : "text-brand-950/45 hover:bg-brand-50 hover:text-brand-900",
                  )}
                >
                  <Icon className="size-[18px]" />
                  <span className="whitespace-nowrap">
                    {item.short}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <Modal
        open={resetOpen}
        onClose={() => {
          if (!resetting) setResetOpen(false);
        }}
        title="Reset demo data?"
        description="This restores the sample pharmacy profile, stock list, photo and last-updated date. Changes you made in this browser will be lost."
        size="sm"
        closeOnBackdrop={!resetting}
        footer={
          <>
            <button
              type="button"
              onClick={() => setResetOpen(false)}
              disabled={resetting}
              className="inline-flex h-11 items-center justify-center rounded-2xl border border-brand-950/10 bg-white px-5 text-sm font-extrabold text-brand-900 transition hover:bg-paper-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-brand-500"
            >
              Keep my changes
            </button>
            <button
              type="button"
              onClick={() => {
                void handleReset();
              }}
              disabled={resetting}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-brand-800 px-5 text-sm font-extrabold text-white transition hover:bg-brand-900 disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            >
              {resetting ? (
                <Spinner className="size-4" />
              ) : (
                <RotateCcw className="size-4" />
              )}
              Reset demo data
            </button>
          </>
        }
      >
        <div className="flex items-start gap-3 rounded-2xl bg-amber-50 p-4 text-[13px] leading-6 text-amber-900 ring-1 ring-inset ring-amber-600/10">
          <RotateCcw className="mt-0.5 size-4 shrink-0" />
          <p>
            Use this before a fresh demo. It only affects the local browser demo
            data and does not sign you out.
          </p>
        </div>
      </Modal>
    </div>
  );
}
