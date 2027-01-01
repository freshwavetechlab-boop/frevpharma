"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  Camera,
  Check,
  Globe,
  ImagePlus,
  MapPin,
  RotateCcw,
  Save,
  ShieldCheck,
  Store,
  Upload,
  UserRoundCheck,
} from "lucide-react";
import Link from "next/link";
import { useLanguage } from "@/components/providers/language-provider";
import { secondaryButton } from "@/components/ui/styles";
import { LicenceUploads } from "@/components/admin/records-screen";
import { useApp } from "@/components/providers/app-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Spinner } from "@/components/ui/loader";
import { INDIAN_STATES, LICENCE_TYPES } from "@/lib/constants";
import { lookupPincode } from "@/lib/pincode";
import type { Pharmacy } from "@/lib/types";
import { cn } from "@/lib/utils";

type ProfileFormState = Pick<
  Pharmacy,
  | "name"
  | "licenceType"
  | "inHospital"
  | "showPurchasePrice"
  | "showSalePrice"
  | "licenceNumber"
  | "licenceHolder"
  | "licenceValidUntil"
  | "issuingAuthority"
  | "addressLine1"
  | "addressLine2"
  | "city"
  | "state"
  | "pincode"
  | "phone"
  | "pharmacistName"
  | "pharmacistRegistrationNumber"
  | "pharmacistQualification"
  | "pharmacistPhotoUrl"
  | "isPublished"
>;

type FieldKey = keyof ProfileFormState;

type FieldErrors = Partial<Record<FieldKey | "photo", string>>;

const selectStyle = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%230c1638' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
  backgroundRepeat: "no-repeat",
  backgroundPosition: "right 0.9rem center",
  backgroundSize: "16px",
};

function toFormState(pharmacy: Pharmacy): ProfileFormState {
  return {
    name: pharmacy.name,
    licenceType: pharmacy.licenceType || LICENCE_TYPES[0],
    inHospital: pharmacy.inHospital,
    showPurchasePrice: pharmacy.showPurchasePrice,
    showSalePrice: pharmacy.showSalePrice,
    licenceNumber: pharmacy.licenceNumber,
    licenceHolder: pharmacy.licenceHolder,
    licenceValidUntil: pharmacy.licenceValidUntil,
    issuingAuthority: pharmacy.issuingAuthority,
    addressLine1: pharmacy.addressLine1,
    addressLine2: pharmacy.addressLine2,
    city: pharmacy.city,
    state: pharmacy.state,
    pincode: pharmacy.pincode,
    phone: pharmacy.phone,
    pharmacistName: pharmacy.pharmacistName,
    pharmacistRegistrationNumber: pharmacy.pharmacistRegistrationNumber,
    pharmacistQualification: pharmacy.pharmacistQualification,
    pharmacistPhotoUrl: pharmacy.pharmacistPhotoUrl,
    isPublished: pharmacy.isPublished,
  };
}

function inputClass(hasError?: boolean) {
  return cn(
    "h-11 w-full rounded-xl border border-brand-950/10 bg-paper-50/60 px-3.5 text-sm font-semibold text-brand-950 placeholder:font-medium placeholder:text-brand-950/30 transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-500/10",
    hasError && "border-rose-400 bg-rose-50/40 focus:border-rose-400 focus:ring-rose-500/10",
  );
}

function Field({
  id,
  label,
  required,
  error,
  helper,
  className,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  helper?: string;
  className?: string;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-extrabold text-brand-900"
      >
        {label}
        {required ? <span className="ml-0.5 text-rose-500">*</span> : null}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-[11.5px] font-semibold leading-4 text-rose-600">
          {t(error)}
        </p>
      ) : helper ? (
        <p className="mt-1.5 text-[11px] leading-4 text-brand-950/40">
          {helper}
        </p>
      ) : null}
    </div>
  );
}

function SectionCard({
  id,
  icon,
  title,
  description,
  children,
}: {
  id?: string;
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-24 rounded-3xl border border-brand-950/8 bg-white p-5 shadow-soft sm:p-6"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700">
          {icon}
        </span>
        <div>
          <h2 className="text-[16px] font-extrabold tracking-[-0.02em] text-brand-950">
            {title}
          </h2>
          <p className="mt-0.5 text-[12px] leading-5 text-brand-950/50">
            {description}
          </p>
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function ProfileScreen() {
  const { pharmacy, mode } = useApp();
  if (!pharmacy) return null;

  return (
    <ProfileForm
      key={`${pharmacy.id}-${mode === "demo" ? pharmacy.stockUpdatedAt : "live"}`}
      pharmacy={pharmacy}
    />
  );
}

function ProfileForm({ pharmacy }: { pharmacy: Pharmacy }) {
  const { t } = useLanguage();
  const { mode, saveProfile, uploadImage, user } = useApp();
  const { toast } = useToast();

  const activated = pharmacy.activation === "approved";
  const [form, setForm] = useState<ProfileFormState>(() =>
    toFormState(pharmacy),
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState<{
    file: File;
    previewUrl: string;
  } | null>(null);

  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!pendingPhoto) return;
    return () => {
      URL.revokeObjectURL(pendingPhoto.previewUrl);
    };
  }, [pendingPhoto]);

  const update = <K extends FieldKey>(key: K, value: ProfileFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setSaved(false);
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const changePincode = async (pincode: string) => {
    update("pincode", pincode);
    const place = await lookupPincode(pincode.trim());
    if (!place) return;
    // Skipped if they have typed something else meanwhile.
    setForm((current) =>
      current.pincode === pincode && current.city === form.city
        ? { ...current, ...place }
        : current,
    );
    setErrors((current) => ({ ...current, city: undefined, state: undefined }));
  };

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({
        title: "That file isn't an image",
        description: "Choose a JPG, PNG or WebP photo.",
        variant: "error",
      });
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Photo is too large",
        description: "Choose an image smaller than 5 MB.",
        variant: "error",
      });
      event.target.value = "";
      return;
    }

    setErrors((current) => {
      if (!current.photo) return current;
      const next = { ...current };
      delete next.photo;
      return next;
    });
    setPendingPhoto({ file, previewUrl: URL.createObjectURL(file) });
    setSaved(false);
  };

  const handleReset = () => {
    setForm(toFormState(pharmacy));
    setPendingPhoto(null);
    setErrors({});
    setFormError(null);
    setSaved(false);
    if (photoInputRef.current) photoInputRef.current.value = "";
  };

  const validate = () => {
    const next: FieldErrors = {};
    const name = form.name.trim();
    const licenceNumber = form.licenceNumber.trim();
    const licenceHolder = form.licenceHolder.trim();
    const addressLine1 = form.addressLine1.trim();
    const city = form.city.trim();
    const pincode = form.pincode.trim();
    const phoneRaw = form.phone.replace(/\D/g, "");
    const phone =
      phoneRaw.length === 12 && phoneRaw.startsWith("91")
        ? phoneRaw.slice(2)
        : phoneRaw;
    const pharmacistName = form.pharmacistName.trim();
    const registration = form.pharmacistRegistrationNumber.trim();

    if (!name) next.name = "Enter the pharmacy name.";
    if (!licenceNumber) next.licenceNumber = "Enter the drug licence number.";
    if (!licenceHolder) next.licenceHolder = "Enter the licence holder's name.";
    if (!addressLine1) next.addressLine1 = "Enter the street address.";
    if (!city) next.city = "Enter the city or district.";
    if (!form.state) next.state = "Select the state.";
    if (!/^[1-9]\d{5}$/.test(pincode)) next.pincode = "Enter a 6-digit PIN code.";
    if (!/^[6-9]\d{9}$/.test(phone)) {
      next.phone = "Enter a 10-digit mobile number.";
    }
    if (!pharmacistName) next.pharmacistName = "Enter the pharmacist's name.";
    if (!registration) {
      next.pharmacistRegistrationNumber = "Enter the registration number.";
    }

    return { errors: next, normalizedPhone: phone };
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const { errors: nextErrors, normalizedPhone } = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSaved(false);
      const firstKey = Object.keys(nextErrors)[0];
      const firstElement =
        firstKey === "photo" ? null : document.getElementById(`profile-${firstKey}`);
      firstElement?.focus();
      return;
    }

    setErrors({});
    setSaving(true);

    try {
      let photoUrl = form.pharmacistPhotoUrl;
      if (pendingPhoto) {
        photoUrl = await uploadImage(pendingPhoto.file, "pharmacist");
      }

      const payload: ProfileFormState = {
        ...form,
        name: form.name.trim(),
        licenceType: form.licenceType.trim(),
        licenceNumber: form.licenceNumber.trim(),
        licenceHolder: form.licenceHolder.trim(),
        issuingAuthority: form.issuingAuthority.trim(),
        addressLine1: form.addressLine1.trim(),
        addressLine2: form.addressLine2.trim(),
        city: form.city.trim(),
        pincode: form.pincode.trim(),
        phone: normalizedPhone,
        pharmacistName: form.pharmacistName.trim(),
        pharmacistRegistrationNumber: form.pharmacistRegistrationNumber.trim(),
        pharmacistQualification: form.pharmacistQualification.trim(),
        pharmacistPhotoUrl: photoUrl,
      };

      await saveProfile(payload);
      setForm(payload);
      setPendingPhoto(null);
      if (photoInputRef.current) photoInputRef.current.value = "";
      setSaved(true);
      toast({
        title: "Profile saved",
        description:
          mode === "demo"
            ? "Your public demo page has been updated."
            : "Your public page has been updated.",
        variant: "success",
      });
    } catch (saveError) {
      setFormError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save your profile. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const licenceOptions = Array.from(
    new Set([...LICENCE_TYPES, form.licenceType].filter(Boolean)),
  );
  const previewPhoto = pendingPhoto?.previewUrl ?? form.pharmacistPhotoUrl;
  const initials = (form.pharmacistName || "Rx").trim().slice(0, 2).toUpperCase();

  return (
    <div className="animate-fade-up">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-brand-600">
            {t("Public page details")}
          </p>
          <h1 className="mt-2 text-[2rem] font-extrabold leading-none tracking-[-0.04em] text-brand-950 sm:text-[2.35rem]">
            {t("Pharmacy profile")}
          </h1>
          <p className="mt-2.5 max-w-xl text-[13.5px] leading-6 text-brand-950/55">
            {t("Keep these details exactly as they appear on your drug licence and pharmacist registration — they are shown publicly on your page.")}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={handleReset}
            disabled={saving}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-brand-950/10 bg-white px-4.5 text-[13px] font-extrabold text-brand-900 shadow-sm transition hover:border-brand-700/20 hover:bg-white disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            <RotateCcw className="size-4 text-brand-600" />
            {t("Reset changes")}
          </button>
          <button
            type="submit"
            form="profile-form"
            disabled={saving}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-brand-800 px-5 text-[13px] font-extrabold text-white shadow-[0_16px_30px_-16px_rgba(16,28,70,0.75)] transition hover:bg-brand-900 disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            {saving ? (
              <>
                <Spinner className="size-4" />
                {t("Saving…")}
              </>
            ) : (
              <>
                <Save className="size-4" />
                {t("Save changes")}
              </>
            )}
          </button>
        </div>
      </div>

      {mode === "demo" ? (
        <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-amber-600/15 bg-amber-50/70 px-4 py-3 text-[12px] font-semibold leading-5 text-amber-900">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <p>
            {t("Demo mode is on. Profile changes are saved in this browser only and are not sent to a server.")}
          </p>
        </div>
      ) : null}

      <form id="profile-form" onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl bg-rose-50 px-4 py-3 text-[12.5px] font-semibold leading-5 text-rose-700 ring-1 ring-inset ring-rose-600/10"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <p>{t(formError)}</p>
          </div>
        ) : null}

        <section className="rounded-3xl border border-brand-950/8 bg-white p-5 shadow-soft sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700">
                <Globe className="size-5" />
              </span>
              <div>
                <h2 className="text-[16px] font-extrabold tracking-[-0.02em] text-brand-950">
                  {t("Public page status")}
                </h2>
                <p className="mt-0.5 max-w-lg text-[12px] leading-5 text-brand-950/50">
                  {t("When published, customers can open your page from the counter QR code or a shared link. Unpublish to hide it from visitors.")}
                </p>
              </div>
            </div>

            {activated ? (
              <label className="flex shrink-0 cursor-pointer items-center gap-3 self-start rounded-2xl border border-brand-950/8 bg-paper-50/60 px-3.5 py-2.5 sm:self-auto">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(event) => update("isPublished", event.target.checked)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "relative h-6 w-11 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 peer-focus-visible:ring-offset-2",
                    form.isPublished ? "bg-brand-600" : "bg-brand-950/15",
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition-all",
                      form.isPublished ? "left-[22px]" : "left-0.5",
                    )}
                  />
                </span>
                <span
                  className={cn(
                    "text-xs font-extrabold",
                    form.isPublished ? "text-brand-800" : "text-brand-950/50",
                  )}
                >
                  {form.isPublished ? t("Published") : t("Hidden")}
                </span>
              </label>
            ) : (
              <Link
                href={`/${pharmacy.slug}/admin`}
                className={secondaryButton}
              >
                {t("Activate website")}
              </Link>
            )}
          </div>

          {activated && !form.isPublished ? (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[11.5px] font-semibold leading-5 text-amber-900 ring-1 ring-inset ring-amber-600/10">
              <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
              {t("Your public page is currently hidden. Save changes after turning this switch on to publish it.")}
            </p>
          ) : null}
        </section>

        <SectionCard
          icon={<Store className="size-5" />}
          title={t("Pharmacy details")}
          description={t("The name customers see at the top of your public page.")}
        >
          <div className="grid gap-4 md:grid-cols-[1.25fr_0.75fr]">
            <Field
              id="profile-name"
              label={t("Pharmacy name")}
              required
              error={errors.name}
            >
              <input
                id="profile-name"
                type="text"
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                placeholder={t("e.g. Sharma Medical Store")}
                autoComplete="organization"
                aria-invalid={Boolean(errors.name)}
                className={inputClass(Boolean(errors.name))}
              />
            </Field>

            <Field
              id="profile-phone"
              label={t("Phone number")}
              required
              error={errors.phone}
              helper={t("Shown on the public page so customers can call ahead.")}
            >
              <input
                id="profile-phone"
                type="tel"
                inputMode="tel"
                value={form.phone}
                onChange={(event) => update("phone", event.target.value)}
                placeholder={t("10-digit mobile number")}
                autoComplete="tel"
                aria-invalid={Boolean(errors.phone)}
                className={inputClass(Boolean(errors.phone))}
              />
            </Field>
          </div>
        </SectionCard>

        <SectionCard
          id="licence"
          icon={<ShieldCheck className="size-5" />}
          title={t("Drug licence")}
          description={t("Shown in the ‘Drug licence’ card on your public page.")}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Field
              id="profile-licenceType"
              label={t("Licence type")}
              required
              error={errors.licenceType}
            >
              <select
                id="profile-licenceType"
                value={form.licenceType}
                onChange={(event) => update("licenceType", event.target.value)}
                style={selectStyle}
                className={cn(inputClass(Boolean(errors.licenceType)), "appearance-none pr-10")}
              >
                {licenceOptions.map((type) => (
                  <option key={type} value={type}>
                    {t(type)}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              id="profile-licenceNumber"
              label={t("Licence number")}
              required
              error={errors.licenceNumber}
            >
              <input
                id="profile-licenceNumber"
                type="text"
                value={form.licenceNumber}
                onChange={(event) => update("licenceNumber", event.target.value)}
                placeholder={t("As printed on the licence")}
                autoComplete="off"
                aria-invalid={Boolean(errors.licenceNumber)}
                className={inputClass(Boolean(errors.licenceNumber))}
              />
            </Field>

            <Field
              id="profile-licenceHolder"
              label={t("Licence holder")}
              required
              error={errors.licenceHolder}
            >
              <input
                id="profile-licenceHolder"
                type="text"
                value={form.licenceHolder}
                onChange={(event) => update("licenceHolder", event.target.value)}
                placeholder={t("Name on the licence")}
                autoComplete="off"
                aria-invalid={Boolean(errors.licenceHolder)}
                className={inputClass(Boolean(errors.licenceHolder))}
              />
            </Field>

            <Field
              id="profile-licenceValidUntil"
              label={t("Valid until")}
              helper={t("Leave blank if you don't want to show a validity date.")}
            >
              <input
                id="profile-licenceValidUntil"
                type="date"
                value={form.licenceValidUntil}
                onChange={(event) =>
                  update("licenceValidUntil", event.target.value)
                }
                className={inputClass()}
              />
            </Field>

            <Field
              id="profile-issuingAuthority"
              label={t("Issuing authority")}
              helper={t("For example: Drug Inspector and district.")}
              className="md:col-span-2"
            >
              <input
                id="profile-issuingAuthority"
                type="text"
                value={form.issuingAuthority}
                onChange={(event) =>
                  update("issuingAuthority", event.target.value)
                }
                placeholder={t("Office that issued the licence")}
                autoComplete="off"
                className={inputClass()}
              />
            </Field>
          </div>
          <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border border-brand-950/10 bg-paper-50/60 p-4">
            <input
              type="checkbox"
              checked={form.inHospital}
              onChange={(event) => update("inHospital", event.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-brand-700"
            />
            <span>
              <span className="block text-sm font-extrabold text-brand-950">
                {t("This pharmacy is inside a hospital")}
              </span>
              <span className="mt-1 block text-[13px] leading-5 text-brand-950/65">
                {t("This only changes the pharmacy type shown on your website.")}
              </span>
            </span>
          </label>
          <fieldset className="mt-5 space-y-3">
            <legend className="text-sm font-extrabold text-brand-950">{t("Public prices")}</legend>
            <p className="text-sm text-brand-950/70">
              {t("Choose which prices visitors see. Hidden prices stay in your inventory.")}
            </p>
            {(["showPurchasePrice", "showSalePrice"] as const).map((key) => (
              <label key={key} className="flex cursor-pointer items-center gap-3 text-sm font-bold">
                <input
                  type="checkbox"
                  checked={form[key]}
                  onChange={(event) => update(key, event.target.checked)}
                  className="size-5 shrink-0 accent-brand-700"
                />
                {key === "showPurchasePrice" ? t("Show purchase price") : t("Show selling price")}
              </label>
            ))}
          </fieldset>
          {user ? (
            <div className="mt-5 border-t border-brand-950/8 pt-5">
              <h3 className="text-sm font-extrabold text-brand-950">
                {t("Upload your licence")}
              </h3>
              <p className="mb-4 mt-1 text-[13px] leading-5 text-brand-950/65">
                {t("Add a photo or PDF of your drug licence and any other document. They appear on your website straight away.")}
              </p>
              <LicenceUploads
                owner={{ userId: user.id, pharmacyId: pharmacy.id }}
              />
            </div>
          ) : null}
        </SectionCard>

        <SectionCard
          id="pharmacist"
          icon={<UserRoundCheck className="size-5" />}
          title={t("Registered pharmacist")}
          description={t("Name, registration number and photo are shown publicly.")}
        >
          <div className="flex flex-col gap-4 rounded-2xl border border-brand-950/8 bg-paper-50/60 p-4 sm:flex-row sm:items-center">
            <div className="relative h-[124px] w-[104px] shrink-0 overflow-hidden rounded-3xl bg-brand-100 ring-1 ring-brand-950/8">
              {previewPhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewPhoto}
                  alt={t("Pharmacist photo preview")}
                  className="size-full object-cover"
                />
              ) : (
                <span className="grid size-full place-items-center text-2xl font-extrabold text-brand-700">
                  {initials}
                </span>
              )}
              {pendingPhoto ? (
                <span className="absolute left-1.5 top-1.5 rounded-full bg-brand-900/85 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.1em] text-white">
                  {t("New")}
                </span>
              ) : null}
            </div>

            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-xs font-extrabold text-brand-900">
                <Camera className="size-4 text-brand-600" />
                {t("Pharmacist photo")}
              </p>
              <p className="mt-1 max-w-md text-[11.5px] leading-5 text-brand-950/45">
                {t("A clear, recent passport-style photo works best. JPG, PNG or WebP, up to 5 MB. The image is resized before saving.")}
              </p>
              {!previewPhoto ? (
                <p className="mt-2 flex items-center gap-1.5 text-[13px] font-bold text-amber-800">
                  <AlertCircle className="size-4 shrink-0" />
                  {t("Photo not uploaded. Please upload it.")}
                </p>
              ) : null}
              {pendingPhoto ? (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 ring-1 ring-inset ring-amber-600/15">
                  <ImagePlus className="size-3.5" />
                  {t("New photo selected — save changes to publish it.")}
                </p>
              ) : null}
              {errors.photo ? (
                <p className="mt-2 text-[11.5px] font-semibold text-rose-600">
                  {t(errors.photo)}
                </p>
              ) : null}

              <div className="mt-3 flex flex-wrap gap-2">
                <input
                  ref={photoInputRef}
                  id="profile-photo"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={handlePhotoChange}
                />
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  disabled={saving}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-brand-950/10 bg-white px-3.5 text-xs font-extrabold text-brand-900 shadow-sm transition hover:border-brand-700/25 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
                >
                  <Upload className="size-3.5 text-brand-600" />
                  {pendingPhoto ? t("Choose a different photo") : t("Upload photo")}
                </button>
                {pendingPhoto ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingPhoto(null);
                      if (photoInputRef.current) photoInputRef.current.value = "";
                    }}
                    disabled={saving}
                    className="inline-flex h-10 items-center justify-center rounded-xl px-3.5 text-xs font-extrabold text-brand-950/50 transition hover:bg-white hover:text-brand-900 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-brand-500"
                  >
                    {t("Cancel new photo")}
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <Field
              id="profile-pharmacistName"
              label={t("Pharmacist's name")}
              required
              error={errors.pharmacistName}
            >
              <input
                id="profile-pharmacistName"
                type="text"
                value={form.pharmacistName}
                onChange={(event) =>
                  update("pharmacistName", event.target.value)
                }
                placeholder={t("Full name as on the registration")}
                autoComplete="off"
                aria-invalid={Boolean(errors.pharmacistName)}
                className={inputClass(Boolean(errors.pharmacistName))}
              />
            </Field>

            <Field
              id="profile-pharmacistRegistrationNumber"
              label={t("Registration number")}
              required
              error={errors.pharmacistRegistrationNumber}
            >
              <input
                id="profile-pharmacistRegistrationNumber"
                type="text"
                value={form.pharmacistRegistrationNumber}
                onChange={(event) =>
                  update("pharmacistRegistrationNumber", event.target.value)
                }
                placeholder={t("State pharmacy council registration no.")}
                autoComplete="off"
                aria-invalid={Boolean(errors.pharmacistRegistrationNumber)}
                className={inputClass(Boolean(errors.pharmacistRegistrationNumber))}
              />
            </Field>

            <Field
              id="profile-pharmacistQualification"
              label={t("Qualification")}
              helper={t("For example: B.Pharm, Registered Pharmacist.")}
              className="md:col-span-2"
            >
              <input
                id="profile-pharmacistQualification"
                type="text"
                value={form.pharmacistQualification}
                onChange={(event) =>
                  update("pharmacistQualification", event.target.value)
                }
                placeholder={t("Qualification shown on the public page")}
                autoComplete="off"
                className={inputClass()}
              />
            </Field>
          </div>
        </SectionCard>

        <SectionCard
          id="address"
          icon={<MapPin className="size-5" />}
          title={t("Pharmacy address")}
          description={t("The premises address shown on your public page and used for directions.")}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Field
              id="profile-addressLine1"
              label={t("Address line 1")}
              required
              error={errors.addressLine1}
              className="md:col-span-2"
            >
              <input
                id="profile-addressLine1"
                type="text"
                value={form.addressLine1}
                onChange={(event) =>
                  update("addressLine1", event.target.value)
                }
                placeholder={t("Shop / building number and street")}
                autoComplete="address-line1"
                aria-invalid={Boolean(errors.addressLine1)}
                className={inputClass(Boolean(errors.addressLine1))}
              />
            </Field>

            <Field
              id="profile-addressLine2"
              label={t("Address line 2")}
              helper={t("Optional landmark or locality.")}
              className="md:col-span-2"
            >
              <input
                id="profile-addressLine2"
                type="text"
                value={form.addressLine2}
                onChange={(event) =>
                  update("addressLine2", event.target.value)
                }
                placeholder={t("Landmark, locality or market")}
                autoComplete="address-line2"
                className={inputClass()}
              />
            </Field>

            <Field
              id="profile-pincode"
              label={t("PIN code")}
              required
              error={errors.pincode}
            >
              <input
                id="profile-pincode"
                type="text"
                inputMode="numeric"
                value={form.pincode}
                onChange={(event) => void changePincode(event.target.value)}
                placeholder={t("6-digit PIN code")}
                autoComplete="postal-code"
                aria-invalid={Boolean(errors.pincode)}
                className={inputClass(Boolean(errors.pincode))}
              />
            </Field>

            <Field
              id="profile-city"
              label={t("City / district")}
              required
              error={errors.city}
            >
              <input
                id="profile-city"
                type="text"
                value={form.city}
                onChange={(event) => update("city", event.target.value)}
                placeholder={t("City or district")}
                autoComplete="address-level2"
                aria-invalid={Boolean(errors.city)}
                className={inputClass(Boolean(errors.city))}
              />
            </Field>

            <Field
              id="profile-state"
              label={t("State")}
              required
              error={errors.state}
            >
              <select
                id="profile-state"
                value={form.state}
                onChange={(event) => update("state", event.target.value)}
                autoComplete="address-level1"
                aria-invalid={Boolean(errors.state)}
                style={selectStyle}
                className={cn(inputClass(Boolean(errors.state)), "appearance-none pr-10")}
              >
                <option value="">{t("Select state")}</option>
                {INDIAN_STATES.map((state) => (
                  <option key={state} value={state}>{t(state)}</option>
                ))}
              </select>
            </Field>

          </div>
        </SectionCard>

        <div className="flex flex-col gap-4 rounded-3xl border border-brand-950/8 bg-white p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-2.5">
            <span
              className={cn(
                "mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl",
                saved
                  ? "bg-emerald-50 text-emerald-600"
                  : "bg-brand-50 text-brand-700",
              )}
            >
              {saved ? (
                <Check className="size-4" strokeWidth={2.6} />
              ) : (
                <ShieldCheck className="size-4" />
              )}
            </span>
            <div>
              <p className="text-[13px] font-extrabold text-brand-950">
                {saved ? t("All changes saved") : t("Ready when you are")}
              </p>
              <p className="mt-0.5 text-[11.5px] leading-5 text-brand-950/45">
                {saved
                  ? t("Your public page now shows the details above.")
                  : t("Saved details appear on your public page straight away.")}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={handleReset}
              disabled={saving}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-brand-950/10 bg-white px-4.5 text-[13px] font-extrabold text-brand-900 transition hover:bg-paper-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-brand-500"
            >
              <RotateCcw className="size-4 text-brand-600" />
              {t("Reset changes")}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-brand-800 px-5 text-[13px] font-extrabold text-white shadow-[0_16px_30px_-16px_rgba(16,28,70,0.75)] transition hover:bg-brand-900 disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            >
              {saving ? (
                <>
                  <Spinner className="size-4" />
                  {t("Saving…")}
                </>
              ) : (
                <>
                  <Save className="size-4" />
                  {t("Save changes")}
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
