"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import {
  AlertCircle,
  ExternalLink,
  FolderOpen,
  Home,
  Languages,
  LayoutDashboard,
  LogOut,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Pill,
  QrCode,
  RefreshCw,
  RotateCcw,
  Store,
  Users,
} from "lucide-react";
import { T, useLanguage } from "@/components/providers/language-provider";
import { useApp } from "@/components/providers/app-provider";
import { useToast } from "@/components/providers/toast-provider";
import { LanguageToggle } from "@/components/public/language-toggle";
import { BackLink, Logo } from "@/components/ui/brand";
import { Spinner, FullPageLoader } from "@/components/ui/loader";
import { Modal } from "@/components/ui/modal";
import { primaryButton, secondaryButton } from "@/components/ui/styles";
import { COMPANY, STORAGE_KEYS } from "@/lib/constants";
import { isTeamMember } from "@/lib/data/requests";
import { cn } from "@/lib/utils";
import { ActivateButton } from "./activate-button";
import { LoginScreen } from "./login-screen";
import { SetupScreen } from "./setup-screen";
import { SiteSwitcher } from "./site-switcher";

const navItems = [
  { path: "", label: "Overview", short: "Home", icon: LayoutDashboard },
  { path: "/stock", label: "Medicine stock", short: "Stock", icon: Pill },
  { path: "/records", label: "Licences & photos", short: "Photos", icon: FolderOpen },
  { path: "/design", label: "Website design", short: "Design", icon: Palette },
  { path: "/profile", label: "Pharmacy profile", short: "Profile", icon: Store },
  { path: "/qr", label: "QR poster", short: "QR", icon: QrCode },
];

function readCollapsed() {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.sidebar) === "collapsed";
  } catch {
    return false;
  }
}

/**
 * The dashboard of the site in the address, or of the owner's own site on
 * /admin. This only decides what to show: row level security is what stops an
 * owner from reading or changing another site.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const { language, setLanguage, t } = useLanguage();
  const {
    mode,
    ready,
    user,
    pharmacy,
    sites,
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

  // Safe to read here: the sidebar is drawn only after the login check, never
  // on the server.
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const toggleSidebar = () => {
    setCollapsed(!collapsed);
    try {
      window.localStorage.setItem(STORAGE_KEYS.sidebar, collapsed ? "" : "collapsed");
    } catch {
      // The choice still applies for this visit.
    }
  };

  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  // The login the check was made for, so the next login never inherits it.
  const [teamUserId, setTeamUserId] = useState<string | null>(null);
  const userId = user?.id;
  const isTeam = Boolean(userId) && teamUserId === userId;

  useEffect(() => {
    if (mode === "demo" || !userId) return;
    isTeamMember()
      .then((member) => setTeamUserId(member ? userId : null))
      .catch(() => undefined);
  }, [mode, userId]);

  useEffect(() => {
    if (ready && user && pharmacy && !slug) {
      router.replace(`/${pharmacy.slug}/admin`);
    }
  }, [pharmacy, ready, router, slug, user]);

  // The address moved to another of this owner's websites. Until that one is
  // loaded nothing may be shown, or an edit could land on the wrong website.
  const switching =
    Boolean(pharmacy) && slug !== pharmacy?.slug && sites.some((site) => site.slug === slug);

  useEffect(() => {
    if (switching) void refresh().catch(() => undefined);
  }, [refresh, slug, switching]);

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

  if (!ready) return <FullPageLoader label={t("Checking your session…")} />;
  if (!user) return <LoginScreen next={null} />;

  if (!pharmacy || switching) {
    if (loadingPharmacy || (switching && !error)) {
      return <FullPageLoader label={t("Loading your pharmacy…")} />;
    }

    if (!error) {
      return (
        <SetupScreen
          team={isTeam}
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
            {t("We couldn't load your pharmacy")}
          </h1>
          <p className="mt-2 break-words text-[13px] leading-6 text-brand-950/55">
            {t(error)}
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
              {t("Try again")}
            </button>
            <button
              type="button"
              onClick={() => {
                void handleSignOut();
              }}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-brand-950/10 bg-paper-50 px-5 text-sm font-extrabold text-brand-900 transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            >
              {t("Sign out")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const base = `/${pharmacy.slug}/admin`;

  if (!slug) return <FullPageLoader label={t("Opening your dashboard…")} />;

  if (slug !== pharmacy.slug) {
    return (
      <div className="grid min-h-dvh place-items-center bg-paper-50 px-5 py-12">
        <div className="w-full max-w-lg rounded-3xl border border-brand-950/10 bg-white p-6 shadow-lift sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Logo />
            <LanguageToggle />
          </div>
          <h1 className="mt-7 text-2xl font-extrabold tracking-[-0.03em] text-brand-950">
            {t("This isn't your website")}
          </h1>
          <p className="mt-2 break-words text-sm leading-6 text-brand-950/70">
            <T
              values={{
                email: <strong className="text-brand-950">{user.email}</strong>,
                address: (
                  <strong className="text-brand-950">
                    {sites.map((site) => `/${site.slug}`).join(", ")}
                  </strong>
                ),
              }}
            >
              {"You are logged in as {email}, which can only manage {address}."}
            </T>
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href={base} className={primaryButton}>
              {t("Open my dashboard")}
            </Link>
            <button
              type="button"
              onClick={() => {
                void handleSignOut();
              }}
              disabled={signingOut}
              className={secondaryButton}
            >
              {t("Sign out")}
            </button>
          </div>
          <div className="mt-6">
            <BackLink>{t("Home")}</BackLink>
          </div>
        </div>
      </div>
    );
  }

  const sideLink = cn(
    "flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] py-2.5 text-[12.5px] font-bold text-white/70 transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400",
    collapsed ? "justify-center" : "px-3.5",
  );
  const initial = (user.email[0] ?? "O").toUpperCase();

  return (
    <div className="min-h-dvh bg-paper-50">
      {/* Desktop sidebar. Collapsed, the labels stay for screen readers. */}
      <aside
        className={cn(
          "no-scrollbar fixed inset-y-0 left-0 z-40 hidden flex-col overflow-y-auto overflow-x-hidden bg-brand-950 pb-5 pt-6 text-white transition-[width] duration-200 motion-reduce:transition-none lg:flex",
          collapsed ? "w-[76px] px-3" : "w-[268px] px-4",
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-brand-600/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="bg-dot-grid pointer-events-none absolute inset-0 opacity-[0.08] [mask-image:linear-gradient(to_bottom,black,transparent_70%)]"
        />

        <div
          className={cn(
            "relative flex items-center gap-3",
            collapsed ? "flex-col" : "justify-between pl-2",
          )}
        >
          <Logo inverted markOnly={collapsed} />
          <button
            type="button"
            onClick={toggleSidebar}
            aria-expanded={!collapsed}
            aria-label={collapsed ? t("Expand menu") : t("Collapse menu")}
            title={collapsed ? t("Expand menu") : t("Collapse menu")}
            className="grid size-9 shrink-0 place-items-center rounded-xl text-white/60 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-brand-400"
          >
            {collapsed ? (
              <PanelLeftOpen className="size-[18px]" />
            ) : (
              <PanelLeftClose className="size-[18px]" />
            )}
          </button>
        </div>

        {mode === "demo" && !collapsed ? (
          <div className="relative mx-1 mt-5 flex items-center gap-2 rounded-xl bg-amber-400/10 px-3 py-2 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-amber-200 ring-1 ring-inset ring-amber-300/15">
            <span className="size-1.5 rounded-full bg-amber-400" />
            {t("Demo mode · browser only")}
          </div>
        ) : null}

        <nav className="relative mt-6" aria-label={t("Dashboard")}>
          <ul className="space-y-1">
            {navItems.map((item) => {
              const href = `${base}${item.path}`;
              const active = pathname === href;
              const Icon = item.icon;
              return (
                <li key={item.path}>
                  <Link
                    href={href}
                    title={collapsed ? t(item.label) : undefined}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl py-2.5 text-[13.5px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400",
                      collapsed ? "justify-center" : "px-3",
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
                    <span className={cn(collapsed && "sr-only")}>{t(item.label)}</span>
                    {active && !collapsed ? (
                      <span className="ml-auto size-1.5 rounded-full bg-amber-300" />
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="relative mt-auto space-y-2 pt-6">
          {collapsed ? (
            <button
              type="button"
              onClick={() => setLanguage(language === "hi" ? "en" : "hi")}
              title={t("Choose language")}
              className={sideLink}
            >
              <Languages className="size-4" />
              <span className="sr-only">{t("Choose language")}</span>
            </button>
          ) : (
            <LanguageToggle />
          )}
          <Link href="/" title={collapsed ? t("FrevPharma home") : undefined} className={sideLink}>
            <Home className="size-4" />
            <span className={cn(collapsed && "sr-only")}>{t("FrevPharma home")}</span>
          </Link>
          {isTeam ? (
            <Link
              href="/team"
              title={collapsed ? t("Open team page") : undefined}
              className={sideLink}
            >
              <Users className="size-4" />
              <span className={cn(collapsed && "sr-only")}>{t("Open team page")}</span>
            </Link>
          ) : null}
          <Link
            href={`/${pharmacy.slug}`}
            target="_blank"
            rel="noreferrer"
            title={collapsed ? t("View public page") : undefined}
            className={sideLink}
          >
            <ExternalLink className="size-4" />
            <span className={cn(collapsed && "sr-only")}>{t("View public page")}</span>
            {collapsed ? null : (
              <span className="ml-auto rounded-md bg-white/10 px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-white/45">
                {pharmacy.paused ? t("Paused") : pharmacy.isPublished ? t("Live") : t("Hidden")}
              </span>
            )}
          </Link>

          {mode === "demo" ? (
            <button
              type="button"
              onClick={() => setResetOpen(true)}
              title={collapsed ? t("Reset demo data") : undefined}
              className={sideLink}
            >
              <RotateCcw className="size-4" />
              <span className={cn(collapsed && "sr-only")}>{t("Reset demo data")}</span>
            </button>
          ) : null}

          {collapsed ? null : (
            <div className="flex items-center gap-2.5 px-1 pt-2">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-500/30 text-xs font-extrabold text-brand-100">
                {initial}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-white">{user.email}</p>
                <p className="mt-0.5 text-[10.5px] text-white/40">{t("Pharmacy owner")}</p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              void handleSignOut();
            }}
            disabled={signingOut}
            title={collapsed ? `${t("Sign out")} (${user.email})` : undefined}
            className={cn(sideLink, "disabled:cursor-wait disabled:opacity-60")}
          >
            {signingOut ? <Spinner className="size-4" /> : <LogOut className="size-4" />}
            <span className={cn(collapsed && "sr-only")}>{t("Sign out")}</span>
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 border-b border-brand-950/8 bg-paper-50/90 backdrop-blur-xl lg:hidden">
        <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Logo />
            {mode === "demo" ? (
              <span className="hidden rounded-full bg-amber-50 px-2 py-1 text-[9.5px] sm:inline font-extrabold uppercase tracking-[0.12em] text-amber-800 ring-1 ring-inset ring-amber-600/15">
                {t("Demo")}
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-1.5">
            {mode === "demo" ? (
              <button
                type="button"
                onClick={() => setResetOpen(true)}
                aria-label={t("Reset demo data")}
                title={t("Reset demo data")}
                className="grid size-9 place-items-center rounded-xl border border-brand-950/10 bg-white/70 text-brand-900 shadow-sm transition hover:bg-white focus-visible:outline-2 focus-visible:outline-brand-500"
              >
                <RotateCcw className="size-4" />
              </button>
            ) : null}
            {isTeam ? (
              <Link
                href="/team"
                aria-label={t("Open team page")}
                title={t("Open team page")}
                className="grid size-9 place-items-center rounded-xl border border-brand-950/10 bg-white/70 text-brand-900 shadow-sm transition hover:bg-white focus-visible:outline-2 focus-visible:outline-brand-500"
              >
                <Users className="size-4" />
              </Link>
            ) : null}
            <Link
              href={`/${pharmacy.slug}`}
              target="_blank"
              rel="noreferrer"
              aria-label={t("View public page")}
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
              aria-label={t("Sign out")}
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
      <div
        className={cn(
          "transition-[padding] duration-200 motion-reduce:transition-none",
          collapsed ? "lg:pl-[76px]" : "lg:pl-[268px]",
        )}
      >
        <main className="mx-auto w-full max-w-[1200px] px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-9">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            {pathname === base ? null : (
              <BackLink href={base}>{t("Back to overview")}</BackLink>
            )}
            <SiteSwitcher slug={pharmacy.slug} />
            <div className="ml-auto flex items-center gap-3">
              {/* The overview has its own, with the details. */}
              {pathname === base ? null : <ActivateButton pharmacy={pharmacy} />}
              <div className="lg:hidden">
                <LanguageToggle />
              </div>
            </div>
          </div>
          {pharmacy.paused ? (
            <p
              role="status"
              className="mb-6 rounded-lg bg-rose-50 px-4 py-3 text-[13px] font-semibold leading-5 text-rose-800"
            >
              {t("Your website is paused, so visitors can't see it. Your data is safe.")}{" "}
              <a
                href={`mailto:${COMPANY.email}`}
                className="font-extrabold underline underline-offset-2"
              >
                {t("Email us to bring it back")}
              </a>
            </p>
          ) : null}
          {children}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        aria-label={t("Dashboard")}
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
                    {t(item.short)}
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
        title={t("Reset demo data?")}
        description={t("This restores the sample pharmacy profile, stock list, photo and last-updated date. Changes you made in this browser will be lost.")}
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
              {t("Keep my changes")}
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
              {t("Reset demo data")}
            </button>
          </>
        }
      >
        <div className="flex items-start gap-3 rounded-2xl bg-amber-50 p-4 text-[13px] leading-6 text-amber-900 ring-1 ring-inset ring-amber-600/10">
          <RotateCcw className="mt-0.5 size-4 shrink-0" />
          <p>
            {t("Use this before a fresh demo. It only affects the local browser demo data and does not sign you out.")}
          </p>
        </div>
      </Modal>
    </div>
  );
}
