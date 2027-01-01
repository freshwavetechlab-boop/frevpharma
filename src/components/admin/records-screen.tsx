"use client";

import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import { AlertCircle, Camera, FileText, Trash2, Upload } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Spinner } from "@/components/ui/loader";
import {
  fieldLabel,
  primaryButton,
  secondaryButton,
  textInput,
} from "@/components/ui/styles";
import {
  addFile,
  deleteFile,
  listFiles,
  setFilePublic,
} from "@/lib/data/files";
import { todayInIndia, weekStart } from "@/lib/dates";
import type { FileKind, PharmacyFile } from "@/lib/types";
import { formatDateOnly } from "@/lib/utils";

export function RecordsScreen() {
  const { pharmacy, user } = useApp();
  if (!pharmacy || !user) return null;
  const owner = { userId: user.id, pharmacyId: pharmacy.id };

  return (
    <div className="animate-fade-up">
      <h1 className="text-[2rem] font-extrabold leading-none tracking-[-0.04em] text-brand-950 sm:text-[2.35rem]">
        Licences and stock photos
      </h1>
      <p className="mt-2.5 max-w-xl text-sm leading-6 text-brand-950/65">
        Licences and documents appear on your website as soon as you upload
        them. Stock photos are only ever visible to you.
      </p>
      <div className="mt-7 grid items-start gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
        <section className={card}>
          <h2 className="mb-4 text-lg font-extrabold text-brand-950">
            Licences and documents
          </h2>
          <LicenceUploads key={`l-${pharmacy.id}`} owner={owner} />
        </section>
        <StockPhotos key={`s-${pharmacy.id}`} owner={owner} />
      </div>
    </div>
  );
}

interface Owner {
  userId: string;
  pharmacyId: string;
}

/** Loads one kind of file and wraps every change with a reload and a message. */
function useFiles({ userId, pharmacyId }: Owner, kind: FileKind) {
  const { toast } = useToast();
  const [files, setFiles] = useState<PharmacyFile[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setFiles(await listFiles(pharmacyId, kind));
      setError(null);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "Please try again.",
      );
    }
  }, [kind, pharmacyId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const run = async (success: string, action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
      toast({ title: success, variant: "success" });
    } catch (actionError) {
      toast({
        title: "That didn't work",
        description:
          actionError instanceof Error
            ? actionError.message
            : "Please try again.",
        variant: "error",
      });
    } finally {
      // Also after a failure: part of a batch may have been saved.
      await load();
      setBusy(false);
    }
  };

  const upload = (
    list: File[],
    details: { label: string; takenOn: string },
    success: string,
  ) =>
    run(success, async () => {
      for (const file of list) {
        await addFile({ userId, pharmacyId }, file, { kind, ...details });
      }
    });

  const remove = (file: PharmacyFile, question: string) => {
    if (window.confirm(question)) {
      void run("Deleted", () => deleteFile(file));
    }
  };

  return { files, error, busy, run, upload, remove };
}

function takeFiles(event: ChangeEvent<HTMLInputElement>) {
  const list = Array.from(event.target.files ?? []);
  event.target.value = "";
  return list;
}

function Status({ error, loading }: { error: string | null; loading: boolean }) {
  if (error) {
    return (
      <p role="alert" className="mt-5 text-sm font-semibold text-rose-700">
        Couldn&apos;t load your files. {error}
      </p>
    );
  }
  return loading ? (
    <p className="mt-5 flex items-center gap-2 text-sm text-brand-950/65">
      <Spinner className="size-4" /> Loading…
    </p>
  ) : null;
}

const card =
  "rounded-3xl border border-brand-950/10 bg-white p-5 shadow-soft sm:p-6";

/** Also used beside the licence details in the pharmacy profile. */
export function LicenceUploads({ owner }: { owner: Owner }) {
  const { files, error, busy, run, upload, remove } = useFiles(owner, "licence");
  const [label, setLabel] = useState("");

  return (
    <div>
      <label htmlFor="licence-label" className={fieldLabel}>
        Document name
      </label>
      <input
        id="licence-label"
        value={label}
        onChange={(event) => setLabel(event.target.value)}
        // In the profile this sits inside a form that Enter would submit.
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
        maxLength={120}
        placeholder="e.g. Drug licence Form 20"
        className={textInput}
      />
      <label
        className={`${secondaryButton} mt-3 w-full cursor-pointer has-focus-visible:outline-2 has-disabled:opacity-50`}
      >
        {busy ? <Spinner className="size-4" /> : <Upload className="size-4" />}
        Upload photo or PDF
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          disabled={busy}
          className="sr-only"
          onChange={(event) => {
            const list = takeFiles(event);
            if (list.length === 0) return;
            void upload(
              list,
              { label: label.trim() || "Drug licence", takenOn: todayInIndia() },
              "Uploaded and shown on your website",
            ).then(() => setLabel(""));
          }}
        />
      </label>

      <Status error={error} loading={files === null} />
      {files?.length === 0 ? (
        <p className="mt-4 flex items-center gap-2.5 rounded-lg bg-amber-50 p-3 text-sm font-bold text-amber-900 ring-1 ring-inset ring-amber-600/20">
          <AlertCircle className="size-4 shrink-0" />
          Licence photo not uploaded. Please upload it.
        </p>
      ) : null}
      <ul className="mt-5 divide-y divide-brand-950/10 empty:hidden">
        {files?.map((file) => (
          <li key={file.id} className="py-4 last:pb-0">
            <div className="flex items-center gap-3">
              <FileText className="size-5 shrink-0 text-brand-500" />
              <a
                href={file.url}
                target="_blank"
                rel="noreferrer"
                className="min-w-0 flex-1 break-words text-sm font-extrabold text-brand-950 underline underline-offset-2"
              >
                {file.label}
              </a>
              <button
                type="button"
                disabled={busy}
                aria-label={`Delete ${file.label}`}
                onClick={() =>
                  remove(file, `Delete “${file.label}”? This can't be undone.`)
                }
                className="grid size-9 place-items-center rounded-lg text-brand-950/60 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-brand-500"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
            <label className="mt-2 flex cursor-pointer items-center gap-2.5 pl-8 text-[13px] font-semibold text-brand-950/75">
              <input
                type="checkbox"
                checked={file.isPublic}
                disabled={busy}
                onChange={(event) => {
                  const isPublic = event.target.checked;
                  void run(
                    isPublic ? "Now on your website" : "Removed from your website",
                    () => setFilePublic(file.id, isPublic),
                  );
                }}
                className="size-4.5 accent-brand-500"
              />
              Show on my website
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StockPhotos({ owner }: { owner: Owner }) {
  const { files, error, busy, upload, remove } = useFiles(owner, "stock");
  const [date, setDate] = useState(todayInIndia);

  // Newest first already, so weeks and days come out in order too.
  const weeks = new Map<string, PharmacyFile[]>();
  for (const file of files ?? []) {
    const week = weekStart(file.takenOn);
    weeks.set(week, [...(weeks.get(week) ?? []), file]);
  }

  return (
    <section className={card}>
      <h2 className="text-lg font-extrabold text-brand-950">Stock photos</h2>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="sm:w-48">
          <label htmlFor="stock-date" className={fieldLabel}>
            Date
          </label>
          <input
            id="stock-date"
            type="date"
            value={date}
            max={todayInIndia()}
            onChange={(event) => setDate(event.target.value || todayInIndia())}
            className={textInput}
          />
        </div>
        <label
          className={`${primaryButton} cursor-pointer has-focus-visible:outline-2 has-disabled:opacity-50`}
        >
          {busy ? <Spinner className="size-4" /> : <Camera className="size-4" />}
          Add photos
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            disabled={busy}
            className="sr-only"
            onChange={(event) => {
              const list = takeFiles(event);
              if (list.length === 0) return;
              void upload(
                list,
                { label: "", takenOn: date },
                `${list.length} photo${list.length === 1 ? "" : "s"} added for ${formatDateOnly(date)}`,
              );
            }}
          />
        </label>
      </div>

      <Status error={error} loading={files === null} />
      {files?.length === 0 ? (
        <p className="mt-6 text-sm leading-6 text-brand-950/65">
          No photos yet. Take one of your shelves each day or week, and
          they&apos;ll be kept here by date.
        </p>
      ) : null}

      {[...weeks].map(([week, photos]) => (
        <div key={week} className="mt-7">
          <h3 className="border-b border-brand-950/10 pb-2 text-sm font-extrabold text-brand-950">
            Week of {formatDateOnly(week)}
          </h3>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {photos.map((photo) => {
              const day = formatDateOnly(photo.takenOn);
              return (
                <li key={photo.id}>
                  <a
                    href={photo.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block overflow-hidden rounded-lg border border-brand-950/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.url}
                      alt={`Stock on ${day}`}
                      loading="lazy"
                      className="aspect-4/3 w-full object-cover"
                    />
                  </a>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-[13px] font-bold text-brand-950">
                      {day}
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      aria-label={`Delete photo from ${day}`}
                      onClick={() =>
                        remove(
                          photo,
                          `Delete this photo from ${day}? This can't be undone.`,
                        )
                      }
                      className="grid size-9 place-items-center rounded-lg text-brand-950/60 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-brand-500"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
