"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, Check } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { Modal } from "@/components/ui/modal";
import { Spinner } from "@/components/ui/loader";
import { CATEGORIES, STATUS_META, STOCK_STATUSES } from "@/lib/constants";
import type { Medicine, MedicineInput, StockStatus } from "@/lib/types";
import { cn, parsePrice } from "@/lib/utils";

const inputClass =
  "h-11 w-full rounded-xl border border-brand-950/10 bg-paper-50/60 px-3.5 text-sm font-semibold text-brand-950 placeholder:font-medium placeholder:text-brand-950/30 transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-500/10";

const labelClass = "mb-1.5 block text-xs font-extrabold text-brand-900";

interface FormState {
  name: string;
  genericName: string;
  manufacturer: string;
  packSize: string;
  category: string;
  status: StockStatus;
  quantity: string;
  prescriptionRequired: boolean;
  purchasePrice: string;
  salePrice: string;
}

const emptyForm: FormState = {
  name: "",
  genericName: "",
  manufacturer: "",
  packSize: "",
  category: "Fever & Pain",
  status: "in_stock",
  quantity: "",
  prescriptionRequired: false,
  purchasePrice: "",
  salePrice: "",
};

interface MedicineFormModalProps {
  open: boolean;
  medicine: Medicine | null;
  showPrices: boolean;
  onClose: () => void;
  onSubmit: (input: MedicineInput, id?: string) => Promise<void>;
}

function formStateFromMedicine(medicine: Medicine | null): FormState {
  if (!medicine) return emptyForm;
  return {
    name: medicine.name,
    genericName: medicine.genericName,
    manufacturer: medicine.manufacturer,
    packSize: medicine.packSize,
    category: medicine.category || "Fever & Pain",
    status: medicine.status,
    quantity: String(medicine.quantity ?? ""),
    prescriptionRequired: medicine.prescriptionRequired,
    purchasePrice: String(medicine.purchasePrice ?? ""),
    salePrice: String(medicine.salePrice ?? ""),
  };
}

/**
 * Mounts a fresh form each time the modal opens, so add and edit sessions
 * never share unsaved edits or validation errors.
 */
export function MedicineFormModal({
  open,
  medicine,
  showPrices,
  onClose,
  onSubmit,
}: MedicineFormModalProps) {
  if (!open) return null;
  return (
    <MedicineFormDialog
      medicine={medicine}
      showPrices={showPrices}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  );
}

function MedicineFormDialog({
  medicine,
  showPrices,
  onClose,
  onSubmit,
}: Omit<MedicineFormModalProps, "open">) {
  const { t } = useLanguage();
  const [form, setForm] = useState<FormState>(() =>
    formStateFromMedicine(medicine),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const handleClose = () => {
    if (!saving) onClose();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const nextErrors: Record<string, string> = {};
    if (!form.name.trim()) nextErrors.name = "Enter the medicine or brand name.";
    if (!form.genericName.trim()) {
      nextErrors.genericName = "Enter the salt or composition.";
    }
    if (!form.packSize.trim()) {
      nextErrors.packSize = "Enter the pack size, e.g. 15 tablets.";
    }
    if (!form.category.trim()) nextErrors.category = "Choose a category.";
    const quantity =
      form.status === "in_stock" ? parsePrice(form.quantity) : null;
    if (Number.isNaN(quantity)) {
      nextErrors.quantity = "Enter a number of packs, e.g. 40.";
    } else if (quantity === 0) {
      nextErrors.quantity = "Choose Out of stock when no packs are left.";
    }
    const purchasePrice = parsePrice(form.purchasePrice);
    const salePrice = parsePrice(form.salePrice);
    if (Number.isNaN(purchasePrice)) {
      nextErrors.purchasePrice = "Enter an amount in rupees, e.g. 24.50.";
    }
    if (Number.isNaN(salePrice)) {
      nextErrors.salePrice = "Enter an amount in rupees, e.g. 32.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      await onSubmit(
        {
          name: form.name,
          genericName: form.genericName,
          manufacturer: form.manufacturer,
          packSize: form.packSize,
          category: form.category,
          status: form.status,
          quantity,
          prescriptionRequired: form.prescriptionRequired,
          purchasePrice,
          salePrice,
        },
        medicine?.id,
      );
    } catch (submitError) {
      setFormError(
        submitError instanceof Error
          ? submitError.message
          : "Could not save this medicine. Please try again.",
      );
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={handleClose}
      title={medicine ? t("Edit medicine") : t("Add medicine")}
      description={
        medicine
          ? t("Update the details or stock status shown on your public page.")
          : t("Add a medicine to your weekly stock list. It appears on the public page immediately.")
      }
      size="lg"
      closeOnBackdrop={!saving}
      footer={
        <>
          <button
            type="button"
            onClick={handleClose}
            disabled={saving}
            className="inline-flex h-11 items-center justify-center rounded-2xl border border-brand-950/10 bg-white px-5 text-sm font-extrabold text-brand-900 transition hover:bg-paper-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-brand-500"
          >
            {t("Cancel")}
          </button>
          <button
            type="submit"
            form="medicine-form"
            disabled={saving}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-brand-800 px-5 text-sm font-extrabold text-white shadow-[0_16px_30px_-16px_rgba(16,28,70,0.75)] transition hover:bg-brand-900 disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            {saving ? (
              <>
                <Spinner className="size-4" />
                {t("Saving…")}
              </>
            ) : (
              <>
                {medicine ? t("Save changes") : t("Add medicine")}
                <Check className="size-4" />
              </>
            )}
          </button>
        </>
      }
    >
      <form id="medicine-form" onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl bg-rose-50 px-3.5 py-3 text-[12.5px] font-semibold leading-5 text-rose-700 ring-1 ring-inset ring-rose-600/10"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <p>{t(formError)}</p>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-[1.15fr_0.85fr]">
          <div>
            <label htmlFor="medicine-name" className={labelClass}>
              {t("Medicine / brand name")} <span className="text-rose-500">*</span>
            </label>
            <input
              id="medicine-name"
              type="text"
              value={form.name}
              onChange={(event) => update("name", event.target.value)}
              placeholder={t("e.g. Dolo 650")}
              autoComplete="off"
              aria-invalid={Boolean(errors.name)}
              className={cn(inputClass, errors.name && "border-rose-400 bg-rose-50/40")}
            />
            {errors.name ? (
              <p className="mt-1.5 text-[11.5px] font-semibold text-rose-600">
                {t(errors.name)}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="medicine-pack" className={labelClass}>
              {t("Pack size")} <span className="text-rose-500">*</span>
            </label>
            <input
              id="medicine-pack"
              type="text"
              value={form.packSize}
              onChange={(event) => update("packSize", event.target.value)}
              placeholder={t("e.g. 15 tablets")}
              autoComplete="off"
              aria-invalid={Boolean(errors.packSize)}
              className={cn(
                inputClass,
                errors.packSize && "border-rose-400 bg-rose-50/40",
              )}
            />
            {errors.packSize ? (
              <p className="mt-1.5 text-[11.5px] font-semibold text-rose-600">
                {t(errors.packSize)}
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <label htmlFor="medicine-generic" className={labelClass}>
            {t("Generic name / salt composition")}{" "}
            <span className="text-rose-500">*</span>
          </label>
          <input
            id="medicine-generic"
            type="text"
            value={form.genericName}
            onChange={(event) => update("genericName", event.target.value)}
            placeholder={t("e.g. Paracetamol 650 mg")}
            autoComplete="off"
            aria-invalid={Boolean(errors.genericName)}
            className={cn(
              inputClass,
              errors.genericName && "border-rose-400 bg-rose-50/40",
            )}
          />
          {errors.genericName ? (
            <p className="mt-1.5 text-[11.5px] font-semibold text-rose-600">
              {t(errors.genericName)}
            </p>
          ) : (
            <p className="mt-1.5 text-[11px] leading-4 text-brand-950/40">
              {t("Shown under the medicine name on the public page.")}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="medicine-manufacturer" className={labelClass}>
              {t("Manufacturer")}{" "}
              {showPrices ? null : (
                <span className="font-semibold text-brand-950/35">{t("(optional)")}</span>
              )}
            </label>
            <input
              id="medicine-manufacturer"
              type="text"
              value={form.manufacturer}
              onChange={(event) => update("manufacturer", event.target.value)}
              placeholder={t("e.g. Micro Labs Ltd")}
              autoComplete="off"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="medicine-category" className={labelClass}>
              {t("Category")} <span className="text-rose-500">*</span>
            </label>
            <select
              id="medicine-category"
              value={form.category}
              onChange={(event) => update("category", event.target.value)}
              className={cn(inputClass, "appearance-none bg-[length:16px] bg-[right_0.9rem_center] bg-no-repeat pr-10")}
              style={{
                backgroundImage:
                  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%230c1638' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
              }}
            >
              {Array.from(new Set([...CATEGORIES, form.category])).map(
                (category) => (
                  <option key={category} value={category}>
                    {t(category)}
                  </option>
                ),
              )}
            </select>
          </div>
        </div>

        {showPrices ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="medicine-purchasePrice" className={labelClass}>
                {t("Purchase price per pack (₹)")}
              </label>
              <input
                id="medicine-purchasePrice"
                type="text"
                inputMode="decimal"
                value={form.purchasePrice}
                onChange={(event) => update("purchasePrice", event.target.value)}
                placeholder={t("e.g. 24.50")}
                autoComplete="off"
                aria-invalid={Boolean(errors.purchasePrice)}
                className={cn(
                  inputClass,
                  errors.purchasePrice && "border-rose-400 bg-rose-50/40",
                )}
              />
              {errors.purchasePrice ? (
                <p className="mt-1.5 text-[11.5px] font-semibold text-rose-600">
                  {t(errors.purchasePrice)}
                </p>
              ) : (
                <p className="mt-1.5 text-[11px] leading-4 text-brand-950/60">
                  {t("What your pharmacy pays (PTR).")}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="medicine-salePrice" className={labelClass}>
                {t("Sale price per pack (₹)")}
              </label>
              <input
                id="medicine-salePrice"
                type="text"
                inputMode="decimal"
                value={form.salePrice}
                onChange={(event) => update("salePrice", event.target.value)}
                placeholder={t("e.g. 32")}
                autoComplete="off"
                aria-invalid={Boolean(errors.salePrice)}
                className={cn(
                  inputClass,
                  errors.salePrice && "border-rose-400 bg-rose-50/40",
                )}
              />
              {errors.salePrice ? (
                <p className="mt-1.5 text-[11.5px] font-semibold text-rose-600">
                  {t(errors.salePrice)}
                </p>
              ) : (
                <p className="mt-1.5 text-[11px] leading-4 text-brand-950/60">
                  {t("What the patient pays (PTC).")}
                </p>
              )}
            </div>
          </div>
        ) : null}

        <div>
          <p className={labelClass}>
            {t("Stock status")} <span className="text-rose-500">*</span>
          </p>
          <div
            role="group"
            aria-label={t("Stock status")}
            className="grid grid-cols-2 gap-2"
          >
            {STOCK_STATUSES.map((status) => {
              const meta = STATUS_META[status];
              const active = form.status === status;
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update("status", status)}
                  className={cn(
                    "flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-[11.5px] font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 sm:text-xs",
                    active
                      ? meta.solid
                      : "border border-brand-950/10 bg-paper-50/60 text-brand-950/55 hover:border-brand-700/20 hover:text-brand-900",
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 shrink-0 rounded-full",
                      active ? "bg-white/80" : meta.dot,
                    )}
                  />
                  {t(meta.label)}
                </button>
              );
            })}
          </div>
        </div>

        {form.status === "in_stock" ? (
          <div>
            <label htmlFor="medicine-quantity" className={labelClass}>
              {t("Quantity (packs)")}{" "}
              <span className="font-semibold text-brand-950/35">{t("(optional)")}</span>
            </label>
            <input
              id="medicine-quantity"
              type="text"
              inputMode="decimal"
              value={form.quantity}
              onChange={(event) => update("quantity", event.target.value)}
              placeholder={t("e.g. 40")}
              autoComplete="off"
              aria-invalid={Boolean(errors.quantity)}
              className={cn(
                inputClass,
                errors.quantity && "border-rose-400 bg-rose-50/40",
              )}
            />
            {errors.quantity ? (
              <p className="mt-1.5 text-[11.5px] font-semibold text-rose-600">
                {t(errors.quantity)}
              </p>
            ) : (
              <p className="mt-1.5 text-[11px] leading-4 text-brand-950/60">
                {t("Shown on the public page. Leave blank to show only “In stock”.")}
              </p>
            )}
          </div>
        ) : null}

        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-brand-950/8 bg-paper-50/50 p-3.5 transition hover:border-brand-700/20">
          <input
            type="checkbox"
            checked={form.prescriptionRequired}
            onChange={(event) =>
              update("prescriptionRequired", event.target.checked)
            }
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className={cn(
              "mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border transition peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 peer-focus-visible:ring-offset-2",
              form.prescriptionRequired
                ? "border-brand-700 bg-brand-700 text-white"
                : "border-brand-950/15 bg-white text-transparent",
            )}
          >
            <Check className="size-3.5" strokeWidth={3} />
          </span>
          <span>
            <span className="block text-[13px] font-extrabold text-brand-950">
              {t("Prescription required")}
            </span>
            <span className="mt-0.5 block text-[11.5px] leading-5 text-brand-950/45">
              {t("Shows a small “Rx” badge next to this medicine on the public page.")}
            </span>
          </span>
        </label>
      </form>
    </Modal>
  );
}
