"use client";

import { useState, type ChangeEvent, type CSSProperties, type ReactNode } from "react";
import { useLanguage } from "@/components/providers/language-provider";
import { useToast } from "@/components/providers/toast-provider";
import { TAGLINE_MAX } from "@/lib/design";
import type { Design } from "@/lib/types";
import { cn } from "@/lib/utils";

const COLOURS: { name: string; hue: number | null }[] = [
  { name: "Navy", hue: null },
  { name: "Green", hue: 155 },
  { name: "Teal", hue: 195 },
  { name: "Blue", hue: 255 },
  { name: "Purple", hue: 300 },
  { name: "Pink", hue: 355 },
  { name: "Red", hue: 25 },
  { name: "Amber", hue: 70 },
];

const TONES: { value: Design["tone"]; label: string }[] = [
  { value: "cream", label: "Soft grey" },
  { value: "white", label: "White" },
  { value: "tint", label: "Tinted" },
];

const TOGGLES: {
  key: "showQr" | "stockFirst";
  label: string;
  help: string;
}[] = [
  {
    key: "showQr",
    label: "Show QR code at the top",
    help: "Turn off for a simple centred heading.",
  },
  {
    key: "stockFirst",
    label: "Put medicine stock first",
    help: "Shows the stock list above licence and pharmacist details.",
  },
];

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="rounded-3xl border border-brand-950/8 bg-white p-5 shadow-soft">
      <legend className="float-left mb-3 w-full text-[15px] font-extrabold tracking-[-0.02em] text-brand-950">
        {title}
      </legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}

/** Colour, logo, tagline and layout. Used by owners and by visitors on /start. */
export function DesignControls({
  design,
  onChange,
  uploadLogo,
}: {
  design: Design;
  onChange: (patch: Partial<Design>) => void;
  uploadLogo: (file: File) => Promise<string>;
}) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);

  const handleLogo = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      onChange({ logoUrl: await uploadLogo(file) });
    } catch (error) {
      toast({
        title: "Could not use that logo",
        description:
          error instanceof Error ? error.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-w-0 space-y-4">
      <Panel title={t("Colour")}>
        <div className="flex flex-wrap gap-2.5">
          {COLOURS.map((colour) => (
            <button
              key={colour.name}
              type="button"
              aria-label={t(colour.name)}
              title={t(colour.name)}
              aria-pressed={design.hue === colour.hue}
              onClick={() => onChange({ hue: colour.hue })}
              style={{ "--site-hue": colour.hue ?? undefined } as CSSProperties}
              className={cn(
                "size-9 rounded-full bg-brand-600 ring-offset-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500",
                colour.hue !== null && "site-hue",
                design.hue === colour.hue && "ring-2 ring-brand-950",
              )}
            />
          ))}
        </div>
        <label className="mt-4 block text-xs font-extrabold text-brand-900">
          {t("Or pick any shade")}
          <input
            type="range"
            min={0}
            max={360}
            value={design.hue ?? 265}
            onChange={(event) => onChange({ hue: Number(event.target.value) })}
            style={{
              background:
                "linear-gradient(in oklch longer hue to right, oklch(0.6 0.13 0), oklch(0.6 0.13 360))",
            }}
            className="mt-2.5 block h-3 w-full cursor-pointer appearance-none rounded-full"
          />
        </label>
      </Panel>

      <Panel title={t("Background")}>
        <div className="flex flex-wrap gap-2">
          {TONES.map((tone) => (
            <label
              key={tone.value}
              className="cursor-pointer rounded-xl border border-brand-950/10 px-3 py-2 text-xs font-extrabold text-brand-900 has-checked:border-brand-700 has-checked:bg-brand-50 has-focus-visible:outline-2 has-focus-visible:outline-brand-500"
            >
              <input
                type="radio"
                name="tone"
                className="sr-only"
                checked={design.tone === tone.value}
                onChange={() => onChange({ tone: tone.value })}
              />
              {t(tone.label)}
            </label>
          ))}
        </div>
      </Panel>

      <Panel title={t("Logo and tagline")}>
        <div className="flex items-center gap-3">
          {design.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={design.logoUrl}
              alt={t("Your logo")}
              className="size-12 rounded-xl border border-brand-950/10 object-contain"
            />
          ) : null}
          <label className="cursor-pointer rounded-xl border border-brand-950/10 bg-white px-3.5 py-2.5 text-xs font-extrabold text-brand-900 shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-brand-500">
            {uploading
              ? t("Uploading…")
              : design.logoUrl
                ? t("Change logo")
                : t("Upload logo")}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={uploading}
              onChange={(event) => void handleLogo(event)}
            />
          </label>
          {design.logoUrl ? (
            <button
              type="button"
              onClick={() => onChange({ logoUrl: "" })}
              className="rounded-lg text-xs font-extrabold text-brand-950/60 hover:text-brand-950 focus-visible:outline-2 focus-visible:outline-brand-500"
            >
              {t("Remove")}
            </button>
          ) : null}
        </div>
        <label className="mt-4 block text-xs font-extrabold text-brand-900">
          {t("Tagline")}
          <textarea
            value={design.tagline}
            onChange={(event) => onChange({ tagline: event.target.value })}
            maxLength={TAGLINE_MAX}
            rows={2}
            placeholder={t("e.g. Serving Hazratganj families since 1998")}
            className="mt-1.5 w-full rounded-xl border border-brand-950/10 bg-paper-50/60 px-3.5 py-2.5 text-sm font-semibold text-brand-950 placeholder:font-medium placeholder:text-brand-950/30 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-500/10"
          />
        </label>
      </Panel>

      <Panel title={t("Layout")}>
        <div className="space-y-3.5">
          {TOGGLES.map((toggle) => (
            <label
              key={toggle.key}
              className="flex cursor-pointer items-start gap-3"
            >
              <input
                type="checkbox"
                checked={design[toggle.key]}
                onChange={(event) =>
                  onChange({ [toggle.key]: event.target.checked })
                }
                className="mt-0.5 size-4.5 shrink-0 accent-brand-700"
              />
              <span className="text-[13px] font-extrabold leading-5 text-brand-900">
                {t(toggle.label)}
                <span className="block text-[11.5px] font-medium text-brand-950/60">
                  {t(toggle.help)}
                </span>
              </span>
            </label>
          ))}
        </div>
      </Panel>
    </div>
  );
}
