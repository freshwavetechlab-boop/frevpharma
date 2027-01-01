"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { AuthFrame } from "@/components/ui/auth-frame";
import { primaryButton } from "@/components/ui/styles";
import { getContactError, readDraft, saveDraft } from "@/lib/draft";
import { ContactFields, type Contact } from "./contact-fields";

/** Takes a new owner's basic details, then opens the designer. */
export function RegisterScreen() {
  const { t } = useLanguage();
  const router = useRouter();
  const [contact, setContact] = useState<Contact>({
    ownerName: "",
    email: "",
    phone: "",
    address: "",
  });
  const [error, setError] = useState<string | null>(null);

  // Read after hydration, so the server and first browser render match.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const { ownerName, email, phone, address } = readDraft();
      setContact((typed) => ({
        ownerName: typed.ownerName || ownerName,
        email: typed.email || email,
        phone: typed.phone || phone,
        address: typed.address || address,
      }));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const problem = getContactError(contact);
    setError(problem);
    if (problem) return;
    saveDraft({ ...readDraft(), ...contact });
    router.push("/start");
  };

  return (
    <AuthFrame
      title={t("New user registration")}
      tab="register"
      notesTitle={t("How it works")}
      notes={[
        t("Fill in your details. All fields are required."),
        t("Design your pharmacy's website and see a preview."),
        t("Send it to us. Our team checks it and contacts you on WhatsApp."),
        t("Once approved, create your password with the same email address."),
      ]}
    >
      <form onSubmit={handleSubmit} noValidate className="grid gap-5 sm:grid-cols-2">
        <ContactFields
          contact={contact}
          onChange={(patch) => setContact((current) => ({ ...current, ...patch }))}
        />
        {error ? (
          <p
            role="alert"
            className="border-l-4 border-rose-600 bg-rose-50 px-3.5 py-3 text-[13px] font-semibold text-rose-800 sm:col-span-2"
          >
            {t(error)}
          </p>
        ) : null}
        <div className="sm:col-span-2">
          <button type="submit" className={`${primaryButton} w-full sm:w-auto`}>
            {t("Continue to design")}
            <ArrowRight className="size-4" />
          </button>
          <p className="mt-3 text-xs leading-5 text-brand-950/65">
            {t("Your details stay in this browser until you send us your design.")}
          </p>
        </div>
      </form>
    </AuthFrame>
  );
}
