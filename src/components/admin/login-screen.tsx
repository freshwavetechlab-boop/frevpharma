"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Eye,
  EyeOff,
  KeyRound,
  Languages,
  LockKeyhole,
  Pill,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Logo } from "@/components/ui/brand";
import { Spinner } from "@/components/ui/loader";
import { DEMO_CREDENTIALS } from "@/lib/constants";

const features = [
  {
    icon: Pill,
    title: "Update stock in a minute",
    body: "Change availability from your phone, or import a CSV list.",
  },
  {
    icon: QrCode,
    title: "One QR poster for the counter",
    body: "Customers scan it to see your licence, pharmacist and stock.",
  },
  {
    icon: Languages,
    title: "English and Hindi",
    body: "The public page switches language with a single tap.",
  },
];

export function LoginScreen({
  signup = false,
  next = "/admin",
}: {
  signup?: boolean;
  /** Where to go after signing in. */
  next?: string;
}) {
  const { mode, ready, user, signIn, signUp } = useApp();
  const router = useRouter();
  const isDemo = mode === "demo";
  const prefill = isDemo && !signup;

  const [email, setEmail] = useState(prefill ? DEMO_CREDENTIALS.email : "");
  const [password, setPassword] = useState(
    prefill ? DEMO_CREDENTIALS.password : "",
  );
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);

  useEffect(() => {
    if (ready && user) {
      router.replace(next);
    }
  }, [next, ready, router, user]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Enter your email address and password.");
      return;
    }

    if (signup && password.length < 8) {
      setError("Use a password of at least 8 characters.");
      return;
    }

    setSubmitting(true);
    const result = signup
      ? await signUp(email, password)
      : await signIn(email, password);
    if (result.error) {
      setError(result.error);
      setSubmitting(false);
      return;
    }
    if ("confirmEmail" in result && result.confirmEmail) {
      setCheckEmail(true);
      setSubmitting(false);
      return;
    }

    router.replace(next);
  };

  const fillDemoCredentials = () => {
    setEmail(DEMO_CREDENTIALS.email);
    setPassword(DEMO_CREDENTIALS.password);
    setError(null);
  };

  return (
    <div className="grid min-h-dvh bg-paper-50 lg:grid-cols-[1.02fr_0.98fr]">
      <aside className="relative hidden overflow-hidden bg-brand-950 px-10 py-10 text-white lg:flex lg:flex-col xl:px-16 xl:py-12">
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-24 size-[420px] rounded-full bg-brand-600/35 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-32 -left-24 size-[380px] rounded-full bg-amber-400/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="bg-dot-grid absolute inset-0 opacity-[0.13] [mask-image:linear-gradient(to_bottom,black,transparent_75%)]"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 160 160"
          className="absolute right-8 top-1/2 size-48 -translate-y-1/2 text-white/[0.045]"
          fill="none"
        >
          <path
            d="M64 16h32v48h48v32H96v48H64V96H16V64h48V16Z"
            fill="currentColor"
          />
        </svg>

        <div className="relative">
          <Logo inverted />
        </div>

        <div className="relative my-auto max-w-xl py-12">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.07] px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-brand-100 ring-1 ring-inset ring-white/10">
            <span className="size-1.5 rounded-full bg-amber-300" />
            For pharmacy owners
          </span>
          <h1 className="mt-6 text-balance text-[2.75rem] font-extrabold leading-[1.06] tracking-[-0.04em] xl:text-[3.35rem]">
            {signup
              ? "Your website is ready for you."
              : "Keep your pharmacy's public page current."}
          </h1>
          <p className="mt-5 max-w-lg text-[15px] leading-7 text-white/60">
            One simple dashboard for your licence details, registered pharmacist
            and weekly medicine stock — with a ready-to-print QR poster for the
            billing counter.
          </p>

          <ul className="mt-10 space-y-5">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <li key={feature.title} className="flex items-start gap-3.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white/[0.08] text-brand-200 ring-1 ring-inset ring-white/10">
                    <Icon className="size-[18px]" />
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-white">
                      {feature.title}
                    </p>
                    <p className="mt-0.5 text-[13px] leading-6 text-white/50">
                      {feature.body}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="relative flex items-center gap-2 text-[11.5px] leading-5 text-white/35">
          <ShieldCheck className="size-4 shrink-0" />
          <p>
            Not affiliated with FSDA or any government
            body.
          </p>
        </div>
      </aside>

      <main className="relative flex min-h-dvh flex-col px-5 py-6 sm:px-8 lg:px-10 lg:py-8 xl:px-16">
        <div
          aria-hidden="true"
          className="bg-dot-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_78%)]"
        />

        <div className="relative flex items-center justify-between gap-4">
          <span className="lg:hidden">
            <Logo />
          </span>
          <Link
            href="/"
            className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-full border border-brand-950/10 bg-white/75 px-3.5 text-[11.5px] font-extrabold text-brand-900 shadow-sm transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            Home
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>

        <div className="relative my-auto flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[430px]">
            <div className="rounded-3xl border border-brand-950/8 bg-white p-6 shadow-lift sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <span className="grid size-11 place-items-center rounded-2xl bg-brand-50 text-brand-700">
                  <LockKeyhole className="size-5" />
                </span>
                {isDemo ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.13em] text-amber-800 ring-1 ring-inset ring-amber-600/15">
                    <span className="size-1.5 rounded-full bg-amber-500" />
                    Demo mode
                  </span>
                ) : null}
              </div>

              <h1 className="mt-5 text-[1.8rem] font-extrabold leading-tight tracking-[-0.035em] text-brand-950">
                {signup ? "Create your login" : "Owner login"}
              </h1>
              <p className="mt-1.5 text-[13.5px] leading-6 text-brand-950/55">
                {signup
                  ? isDemo
                    ? "Demo mode: use the email from your approved request. No real account is created."
                    : "Use the same email as in your website request."
                  : isDemo
                    ? "Demo details are pre-filled. Sign in to manage the sample pharmacy."
                    : "Sign in to manage your pharmacy's website."}
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-1.5 block text-xs font-extrabold text-brand-900"
                  >
                    Email address
                  </label>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="username"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="owner@pharmacy.in"
                    disabled={submitting}
                    className="h-12 w-full rounded-2xl border border-brand-950/10 bg-paper-50/60 px-4 text-sm font-semibold text-brand-950 placeholder:font-medium placeholder:text-brand-950/30 transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-500/10 disabled:opacity-60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-1.5 block text-xs font-extrabold text-brand-900"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={signup ? "new-password" : "current-password"}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder={
                        signup ? "At least 8 characters" : "Enter your password"
                      }
                      disabled={submitting}
                      className="h-12 w-full rounded-2xl border border-brand-950/10 bg-paper-50/60 pl-4 pr-12 text-sm font-semibold text-brand-950 placeholder:font-medium placeholder:text-brand-950/30 transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-500/10 disabled:opacity-60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-xl text-brand-950/40 transition hover:bg-brand-50 hover:text-brand-950 focus-visible:outline-2 focus-visible:outline-brand-500"
                    >
                      {showPassword ? (
                        <EyeOff className="size-[17px]" />
                      ) : (
                        <Eye className="size-[17px]" />
                      )}
                    </button>
                  </div>
                </div>

                {error ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-2xl bg-rose-50 px-3.5 py-3 text-[12.5px] font-semibold leading-5 text-rose-700 ring-1 ring-inset ring-rose-600/10"
                  >
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                    <p>{error}</p>
                  </div>
                ) : null}

                {checkEmail ? (
                  <p
                    role="status"
                    className="rounded-2xl bg-emerald-50 px-3.5 py-3 text-[12.5px] font-semibold leading-5 text-emerald-800 ring-1 ring-inset ring-emerald-600/15"
                  >
                    Check your email and open the link we sent to {email.trim()}
                    . Then log in to open your website.
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={submitting || checkEmail}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand-800 px-5 text-sm font-extrabold text-white shadow-[0_18px_34px_-18px_rgba(16,28,70,0.75)] transition hover:bg-brand-900 active:scale-[0.99] disabled:cursor-wait disabled:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
                >
                  {submitting ? (
                    <>
                      <Spinner className="size-4" />
                      {signup ? "Creating account…" : "Signing in…"}
                    </>
                  ) : (
                    <>
                      {signup
                        ? "Continue"
                        : isDemo
                          ? "Enter demo dashboard"
                          : "Sign in"}
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </button>
              </form>

              <p className="mt-5 text-center text-[13px] text-brand-950/60">
                {signup ? "Already have a login?" : "No website yet?"}{" "}
                <Link
                  href={signup ? "/admin/login" : "/start"}
                  className="font-extrabold text-brand-700 underline underline-offset-2"
                >
                  {signup ? "Log in" : "Design one"}
                </Link>
              </p>

              {prefill ? (
                <div className="mt-5 rounded-2xl border border-amber-600/15 bg-amber-50/70 p-3.5">
                  <div className="flex items-start gap-2.5">
                    <KeyRound className="mt-0.5 size-4 shrink-0 text-amber-700" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold text-amber-900">
                        Demo credentials
                      </p>
                      <p className="mt-1 break-all text-[11.5px] leading-5 text-amber-900/70">
                        {DEMO_CREDENTIALS.email}
                        <br />
                        Password: {DEMO_CREDENTIALS.password}
                      </p>
                      <p className="mt-1.5 text-[11px] leading-5 text-amber-900/55">
                        Data is saved in this browser only. No account is
                        created.
                      </p>
                    </div>
                  </div>
                  {(email !== DEMO_CREDENTIALS.email ||
                    password !== DEMO_CREDENTIALS.password) && (
                    <button
                      type="button"
                      onClick={fillDemoCredentials}
                      className="mt-2.5 inline-flex text-[11.5px] font-extrabold text-amber-900 underline decoration-amber-700/30 underline-offset-2 transition hover:decoration-amber-700"
                    >
                      Fill demo details
                    </button>
                  )}
                </div>
              ) : null}
            </div>

            <p className="mx-auto mt-5 max-w-sm text-center text-[11.5px] leading-5 text-brand-950/40">
              Your public page shows the drug licence, registered pharmacist
              and weekly medicine stock. Medicines are not sold online.
            </p>
          </div>
        </div>

        <p className="relative text-center text-[11px] leading-5 text-brand-950/35 lg:hidden">
          Not affiliated with FSDA or any government
          body.
        </p>
      </main>
    </div>
  );
}
