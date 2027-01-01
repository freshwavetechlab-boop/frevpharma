import type { SupabaseClient } from "@supabase/supabase-js";
import { STORAGE_KEYS } from "../constants";
import { compressImage } from "../image";
import { getSupabaseClient } from "../supabase/client";
import type { FileKind, PharmacyFile } from "../types";
import { makeId } from "../utils";
import { DEMO_DOCUMENTS, DEMO_PHARMACY_ID } from "./demo-documents";
import { readLocalList, writeLocalList } from "./local";

const BUCKET = "pharmacy-files";
const LINK_SECONDS = 60 * 60;
const PAGE = 300;

/** In demo mode `url` holds the whole file as a data: URL. */
interface LocalFile extends PharmacyFile {
  pharmacyId: string;
}

const readLocal = (): LocalFile[] =>
  window.localStorage.getItem(STORAGE_KEYS.files) === null
    ? DEMO_DOCUMENTS
    : readLocalList<LocalFile>(STORAGE_KEYS.files);

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

async function signRows(
  client: SupabaseClient,
  rows: {
    id: string;
    kind: FileKind;
    label: string;
    taken_on: string;
    path: string;
    is_public: boolean;
  }[],
): Promise<PharmacyFile[]> {
  if (rows.length === 0) return [];
  const { data, error } = await client.storage
    .from(BUCKET)
    .createSignedUrls(
      rows.map((row) => row.path),
      LINK_SECONDS,
    );
  check(error);
  const urls = new Map((data ?? []).map((item) => [item.path, item.signedUrl]));
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    label: row.label,
    takenOn: row.taken_on,
    isPublic: row.is_public,
    isPdf: row.path.endsWith(".pdf"),
    path: row.path,
    url: urls.get(row.path) ?? "",
  }));
}

export async function listFiles(
  pharmacyId: string,
  kind: FileKind,
  { publicOnly = false, limit = Infinity } = {},
): Promise<PharmacyFile[]> {
  const client = getSupabaseClient();
  if (!client) {
    const files = readLocal()
      .filter(
        (file) =>
          file.pharmacyId === pharmacyId &&
          file.kind === kind &&
          (file.isPublic || !publicOnly),
      )
      .sort((a, b) => b.takenOn.localeCompare(a.takenOn))
      .slice(0, limit);
    // Browsers refuse to open data: URLs in a new tab, but allow blob: ones.
    return Promise.all(
      files.map(async (file) => ({
        ...file,
        url: URL.createObjectURL(await (await fetch(file.url)).blob()),
      })),
    );
  }

  if (pharmacyId === DEMO_PHARMACY_ID) {
    return kind === "licence" ? DEMO_DOCUMENTS : [];
  }

  const files: PharmacyFile[] = [];
  while (files.length < limit) {
    const size = Math.min(PAGE, limit - files.length);
    let query = client
      .from("pharmacy_files")
      .select("id, kind, label, taken_on, path, is_public")
      .eq("pharmacy_id", pharmacyId)
      .eq("kind", kind);
    if (publicOnly) query = query.eq("is_public", true);
    const { data, error } = await query
      .order("taken_on", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id")
      .range(files.length, files.length + size - 1);
    check(error);
    files.push(...(await signRows(client, data ?? [])));
    if ((data ?? []).length < size) break;
  }
  return files;
}

export async function addFile(
  owner: { userId: string; pharmacyId: string },
  file: File,
  details: Pick<PharmacyFile, "kind" | "label" | "takenOn">,
) {
  const client = getSupabaseClient();
  const isPdf = details.kind === "licence" && file.type === "application/pdf";
  if (isPdf && file.size > 10 * 1024 * 1024) {
    throw new Error("Please choose a PDF smaller than 10 MB.");
  }
  const blob = isPdf
    ? file
    : (
        await compressImage(file, {
          // Large enough to read labels; browser storage only fits small ones.
          maxSize: client ? 1800 : 900,
          quality: client ? 0.8 : 0.6,
          maxMegabytes: 25,
        })
      ).blob;

  if (!client) {
    const id = makeId();
    const url = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("This file could not be read."));
      reader.readAsDataURL(blob);
    });
    writeLocalList<LocalFile>(STORAGE_KEYS.files, [
      {
        ...details,
        id,
        path: id,
        url,
        isPdf,
        isPublic: details.kind === "licence",
        pharmacyId: owner.pharmacyId,
      },
      ...readLocal(),
    ]);
    return;
  }

  const path = `${owner.userId}/${details.kind}/${makeId()}.${isPdf ? "pdf" : "jpg"}`;
  const { error } = await client.storage
    .from(BUCKET)
    .upload(path, blob, { contentType: isPdf ? "application/pdf" : "image/jpeg" });
  check(error);

  const { error: rowError } = await client.from("pharmacy_files").insert({
    pharmacy_id: owner.pharmacyId,
    kind: details.kind,
    label: details.label,
    taken_on: details.takenOn,
    path,
    // Documents go on the website; stock photos are the owner's own record.
    is_public: details.kind === "licence",
  });
  if (rowError) {
    // Don't leave a file behind that the owner can't see or delete.
    await client.storage.from(BUCKET).remove([path]);
    throw new Error(rowError.message);
  }
}

export async function setFilePublic(id: string, isPublic: boolean) {
  const client = getSupabaseClient();
  if (!client) {
    writeLocalList(
      STORAGE_KEYS.files,
      readLocal().map((file) => (file.id === id ? { ...file, isPublic } : file)),
    );
    return;
  }
  const { error } = await client
    .from("pharmacy_files")
    .update({ is_public: isPublic })
    .eq("id", id);
  check(error);
}

export async function deleteFile(file: PharmacyFile) {
  const client = getSupabaseClient();
  if (!client) {
    writeLocalList(
      STORAGE_KEYS.files,
      readLocal().filter((item) => item.id !== file.id),
    );
    return;
  }
  const { error } = await client.storage.from(BUCKET).remove([file.path]);
  check(error);
  const { error: rowError } = await client
    .from("pharmacy_files")
    .delete()
    .eq("id", file.id);
  check(rowError);
}
