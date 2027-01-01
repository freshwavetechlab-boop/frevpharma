"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
} from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useApp } from "@/components/providers/app-provider";
import { AuthFrame } from "@/components/ui/auth-frame";
import { Spinner } from "@/components/ui/loader";
import { fieldLabel, primaryButton, textInput } from "@/components/ui/styles";
import { DEMO_CREDENTIALS } from "@/lib/constants";

export function LoginScreen({
  signup = false,
  next = "/admin",
}: {
  signup?: boolean;
  /** Where to go after signing in; null when the page itself takes over. */
  next?: string | null;
}) {
  const { t } = useLanguage();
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
    if (ready && user && next) {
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

    if (next) router.replace(next);
  };

  const fillDemoCredentials = () => {
    setEmail(DEMO_CREDENTIALS.email);
    setPassword(DEMO_CREDENTIALS.password);
    setError(null);
  };

  return (
    <AuthFrame
      title={signup ? t("Create your password") : t("Login")}
      notesTitle={t("Please note")}
      notes={
        signup
          ? [
              t("Use the same email you registered with."),
              t("Choose a password of at least 8 characters."),
              t("We email you a link. Open it to confirm your address, then log in."),
            ]
          : [
              t("Log in with the email and password of your website."),
              t("No login yet? Design your website and choose “Make it yours”. We email it to you."),
              t("Each login opens only its own pharmacy's website."),
              t("Never share your password. Our team will not ask for it."),
            ]
      }
    >
      {isDemo ? (
        <p className="mb-5 border-l-4 border-amber-500 bg-amber-50 px-3.5 py-3 text-[13px] font-semibold text-amber-900">
          {signup
            ? t("Demo mode: use the email you registered with. No real account is created.")
            : t("Demo mode: the sample pharmacy's login is filled in.")}
        </p>
      ) : null}
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="login-email"
            className={fieldLabel}
          >
            {t("Email address")}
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
            className={`${textInput} disabled:opacity-60`}
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className={fieldLabel}
          >
            {t("Password")}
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
                signup ? t("At least 8 characters") : t("Enter your password")
              }
              disabled={submitting}
              className={`${textInput} pr-12 disabled:opacity-60`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? t("Hide password") : t("Show password")}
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
            <p>{t(error)}</p>
          </div>
        ) : null}

        {checkEmail ? (
          <p
            role="status"
            className="rounded-2xl bg-emerald-50 px-3.5 py-3 text-[12.5px] font-semibold leading-5 text-emerald-800 ring-1 ring-inset ring-emerald-600/15"
          >
            {t("Check your email and open the link we sent to {email}. Then log in to open your website.", { email: email.trim() })}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitting || checkEmail}
          className={`${primaryButton} w-full sm:w-auto`}
        >
          {submitting ? (
            <>
              <Spinner className="size-4" />
              {signup ? t("Creating account…") : t("Signing in…")}
            </>
          ) : (
            <>
              {signup
                ? t("Continue")
                : isDemo
                  ? t("Enter demo dashboard")
                  : t("Sign in")}
              <ArrowRight className="size-4" />
            </>
          )}
        </button>
      </form>

      {signup || isDemo ? null : (
        <p className="mt-5 text-[13px]">
          <Link
            href="/account"
            className="font-extrabold text-brand-700 underline underline-offset-2"
          >
            {t("Forgot your password?")}
          </Link>
        </p>
      )}
      {signup ? (
        <p className="mt-5 text-[13px] text-brand-950/70">
          {t("Already have a login?")}{" "}
          <Link
            href="/admin"
            className="font-extrabold text-brand-700 underline underline-offset-2"
          >
            {t("Log in")}
          </Link>
        </p>
      ) : next === "/team" ? null : (
        <p className="mt-5 text-[13px] text-brand-950/70">
          {t("New user?")}{" "}
          <Link
            href="/start"
            className="font-extrabold text-brand-700 underline underline-offset-2"
          >
            {t("Register here")}
          </Link>
        </p>
      )}
      {prefill ? (
        <div className="mt-5 rounded-2xl border border-amber-600/15 bg-amber-50/70 p-3.5">
          <div className="flex items-start gap-2.5">
            <KeyRound className="mt-0.5 size-4 shrink-0 text-amber-700" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold text-amber-900">
                {t("Demo credentials")}
              </p>
              <p className="mt-1 break-all text-[11.5px] leading-5 text-amber-900/70">
                {DEMO_CREDENTIALS.email}
                <br />
                {t("Password")}: {DEMO_CREDENTIALS.password}
              </p>
              <p className="mt-1.5 text-[11px] leading-5 text-amber-900/55">
                {t("Data is saved in this browser only. No account is created.")}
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
              {t("Fill demo details")}
            </button>
          )}
        </div>
      ) : null}
    </AuthFrame>
  );
}
