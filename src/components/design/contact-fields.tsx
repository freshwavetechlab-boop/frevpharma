import { useLanguage } from "@/components/providers/language-provider";
import { fieldLabel, textInput } from "@/components/ui/styles";
import type { Draft } from "@/lib/draft";

export type Contact = Pick<Draft, "ownerName" | "email" | "phone" | "address">;

/** The owner's details, in a two-column grid. */
export function ContactFields({
  contact,
  onChange,
  emailLocked = false,
}: {
  contact: Contact;
  /** The website is being added to this login, so its email stays. */
  emailLocked?: boolean;
  onChange: (patch: Partial<Contact>) => void;
}) {
  const { t } = useLanguage();
  return (
    <>
      <div className="sm:col-span-2">
        <label htmlFor="contact-name" className={fieldLabel}>
          {t("Full name")}
        </label>
        <input
          id="contact-name"
          value={contact.ownerName}
          onChange={(event) => onChange({ ownerName: event.target.value })}
          required
          maxLength={120}
          autoComplete="name"
          className={textInput}
        />
      </div>
      <div>
        <label htmlFor="contact-email" className={fieldLabel}>
          {t("Email (you'll log in with this)")}
        </label>
        <input
          id="contact-email"
          type="email"
          readOnly={emailLocked}
          value={contact.email}
          onChange={(event) => onChange({ email: event.target.value })}
          required
          maxLength={200}
          autoComplete="email"
          className={`${textInput} read-only:bg-paper-50`}
        />
      </div>
      <div>
        <label htmlFor="contact-phone" className={fieldLabel}>
          {t("Phone number")}
        </label>
        <input
          id="contact-phone"
          type="tel"
          value={contact.phone}
          onChange={(event) => onChange({ phone: event.target.value })}
          required
          maxLength={20}
          autoComplete="tel"
          className={textInput}
        />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="contact-address" className={fieldLabel}>
          {t("Pharmacy address")}
        </label>
        <textarea
          id="contact-address"
          value={contact.address}
          onChange={(event) => onChange({ address: event.target.value })}
          required
          maxLength={200}
          rows={2}
          autoComplete="street-address"
          placeholder={t("Shop number, street and area")}
          className={`${textInput} h-auto py-2.5`}
        />
      </div>
    </>
  );
}
