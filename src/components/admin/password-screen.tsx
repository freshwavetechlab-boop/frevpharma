"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLanguage } from "@/components/providers/language-provider";
import { AuthFrame } from "@/components/ui/auth-frame";
import { Spinner } from "@/components/ui/loader";
import { fieldLabel, primaryButton, textInput } from "@/components/ui/styles";
import { isTeamMember } from "@/lib/data/requests";
import { getSupabaseClient } from "@/lib/supabase/client";

/** Opened from an email to choose a password, or directly to ask for that email. */
export function PasswordScreen() {
  const { t } = useLanguage();
  const params = useSearchParams();
  const type = params.get("type") === "invite" ? "invite" : "recovery";
  const [token, setToken] = useState(params.get("token_hash"));
  const [opened, setOpened] = useState(false);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const savePassword = async () => {
    const client = getSupabaseClient();
    if (!client) throw new Error("Demo mode: no emails or passwords are used here.");
    if (value.length < 8) throw new Error("Use a password of at least 8 characters.");
    // Used up here and not on opening, so mail scanners can't spend the link.
    if (!opened) {
      const { error: linkError } = await client.auth.verifyOtp({
        token_hash: token ?? "",
        type,
      });
      if (linkError) {
        setToken(null);
        setValue("");
        throw new Error("This link has expired or was already used. Enter your email to get a new one.");
      }
      setOpened(true);
    }
    const { error: saveError } = await client.auth.updateUser({ password: value });
    if (saveError) throw new Error(saveError.message);
    // A full page load picks up the new login everywhere.
    window.location.assign((await isTeamMember()) ? "/team" : "/admin");
  };

  const sendLink = async () => {
    const client = getSupabaseClient();
    if (!client) throw new Error("Demo mode: no emails or passwords are used here.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value.trim())) {
      throw new Error("Enter a valid email address.");
    }
    const { error: sendError } = await client.auth.resetPasswordForEmail(value.trim());
    if (sendError) throw new Error(sendError.message);
    setSent(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await (token ? savePassword() : sendLink());
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthFrame
      title={token ? t("Set your password") : t("Get a password link")}
      notesTitle={t("Please note")}
      notes={[
        token
          ? t("Choose a password of at least 8 characters.")
          : t("Use the same email as in your approved request."),
        t("Never share your password. Our team will not ask for it."),
      ]}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="account-value" className={fieldLabel}>
            {token ? t("New password") : t("Email address")}
          </label>
          <input
            key={token ? "password" : "email"}
            id="account-value"
            type={token ? "password" : "email"}
            autoComplete={token ? "new-password" : "username"}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            disabled={busy || sent}
            className={`${textInput} disabled:opacity-60`}
          />
        </div>
        {error ? (
          <p
            role="alert"
            className="rounded-2xl bg-rose-50 px-3.5 py-3 text-[12.5px] font-semibold leading-5 text-rose-700"
          >
            {t(error)}
          </p>
        ) : null}
        {sent ? (
          <p
            role="status"
            className="rounded-2xl bg-emerald-50 px-3.5 py-3 text-[12.5px] font-semibold leading-5 text-emerald-800"
          >
            {t("If {email} has a login with us, a link is on its way. Check your spam folder too.", {
              email: value.trim(),
            })}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={busy || sent}
          className={`${primaryButton} w-full sm:w-auto`}
        >
          {busy ? <Spinner className="size-4" /> : null}
          {token ? t("Save password and log in") : t("Email me a link")}
        </button>
      </form>
      <p className="mt-5 text-[13px]">
        <Link
          href="/admin"
          className="font-extrabold text-brand-700 underline underline-offset-2"
        >
          {t("Log in")}
        </Link>
      </p>
    </AuthFrame>
  );
}
