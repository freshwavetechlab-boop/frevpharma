"use client";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { DEMO_CREDENTIALS, STORAGE_KEYS } from "@/lib/constants";
import { compressImage } from "@/lib/image";
import { createSeedPharmacy } from "@/lib/seed";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { StockRow } from "@/lib/stock-import";
import type {
  AppUser,
  MedicineInput,
  OwnSite,
  Pharmacy,
  StoreMode,
} from "@/lib/types";
import { makeId } from "@/lib/utils";
import {
  DEMO_UPDATED_EVENT,
  LOCAL_OWNER_ID,
  readLocalPharmacy,
  readLocalUser,
  readOwnLocalPharmacy,
  writeLocalPharmacy,
  writeLocalUser,
} from "@/lib/data/local";
import {
  claimSupabaseSite,
  deleteSupabaseMedicine,
  fetchSupabaseOwnSites,
  getNextMedicineSortOrder,
  insertSupabaseMedicine,
  saveSupabaseStock,
  updateSupabaseMedicine,
  updateSupabaseProfile,
  uploadSupabaseImage,
} from "@/lib/data/supabase";

interface AppContextValue {
  mode: StoreMode;
  ready: boolean;
  user: AppUser | null;
  /** The website being managed: the one in the address, or the first. */
  pharmacy: Pharmacy | null;
  /** Every website of this login. */
  sites: OwnSite[];
  loadingPharmacy: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  /** `confirmEmail` is true when the address must be verified before sign-in. */
  signUp: (
    email: string,
    password: string,
  ) => Promise<{ error?: string; confirmEmail?: boolean }>;
  signOut: () => Promise<void>;
  saveProfile: (patch: Partial<Pharmacy>) => Promise<void>;
  saveMedicine: (input: MedicineInput, id?: string) => Promise<void>;
  deleteMedicine: (id: string) => Promise<void>;
  importMedicines: (rows: StockRow[]) => Promise<void>;
  uploadImage: (file: File, kind: "pharmacist" | "logo") => Promise<string>;
  resetDemo: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error) return error;
  return "Something went wrong. Please try again.";
}

function toAppUser(user: User | null | undefined): AppUser | null {
  if (!user) return null;
  return { id: user.id, email: user.email ?? "owner" };
}

function cleanMedicineInput(input: MedicineInput): MedicineInput {
  return {
    name: input.name.trim(),
    genericName: input.genericName.trim(),
    manufacturer: input.manufacturer.trim(),
    packSize: input.packSize.trim(),
    category: input.category,
    status: input.status,
    quantity: input.status === "in_stock" ? input.quantity : null,
    prescriptionRequired: Boolean(input.prescriptionRequired),
    purchasePrice: input.purchasePrice,
    salePrice: input.salePrice,
  };
}

function mergeProfilePatch(current: Pharmacy, patch: Partial<Pharmacy>): Pharmacy {
  return {
    ...current,
    name: patch.name ?? current.name,
    licenceType: patch.licenceType ?? current.licenceType,
    inHospital: patch.inHospital ?? current.inHospital,
    showPurchasePrice: patch.showPurchasePrice ?? current.showPurchasePrice,
    showSalePrice: patch.showSalePrice ?? current.showSalePrice,
    licenceNumber: patch.licenceNumber ?? current.licenceNumber,
    licenceHolder: patch.licenceHolder ?? current.licenceHolder,
    licenceValidUntil: patch.licenceValidUntil ?? current.licenceValidUntil,
    issuingAuthority: patch.issuingAuthority ?? current.issuingAuthority,
    addressLine1: patch.addressLine1 ?? current.addressLine1,
    addressLine2: patch.addressLine2 ?? current.addressLine2,
    city: patch.city ?? current.city,
    state: patch.state ?? current.state,
    pincode: patch.pincode ?? current.pincode,
    phone: patch.phone ?? current.phone,
    pharmacistName: patch.pharmacistName ?? current.pharmacistName,
    pharmacistRegistrationNumber:
      patch.pharmacistRegistrationNumber ??
      current.pharmacistRegistrationNumber,
    pharmacistQualification:
      patch.pharmacistQualification ?? current.pharmacistQualification,
    pharmacistPhotoUrl:
      patch.pharmacistPhotoUrl ?? current.pharmacistPhotoUrl,
    isPublished: patch.isPublished ?? current.isPublished,
    design: patch.design ?? current.design,
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const mode: StoreMode = isSupabaseConfigured() ? "supabase" : "demo";

  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AppUser | null>(null);
  const [pharmacy, setPharmacy] = useState<Pharmacy | null>(null);
  const [ownSites, setOwnSites] = useState<OwnSite[]>([]);
  const [loadingPharmacy, setLoadingPharmacy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadForUser = useCallback(
    async (nextUser: AppUser, clientArg?: SupabaseClient | null) => {
      const client = clientArg ?? getSupabaseClient();
      if (!client) throw new Error("Supabase is not configured.");

      setLoadingPharmacy(true);
      try {
        const slug = window.location.pathname.split("/")[1].toLowerCase();
        let own = await fetchSupabaseOwnSites(client, nextUser.id, slug);
        if (!own.pharmacy) {
          // First login. Still null if this email never registered.
          await claimSupabaseSite(client);
          own = await fetchSupabaseOwnSites(client, nextUser.id, slug);
        }
        setPharmacy(own.pharmacy);
        setOwnSites(own.sites);
        setError(null);
      } catch (loadError) {
        const message = getErrorMessage(loadError);
        setError(message);
        throw loadError;
      } finally {
        setLoadingPharmacy(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (mode !== "demo") return;

    let cancelled = false;

    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEYS.pharmacy) {
        setPharmacy(readOwnLocalPharmacy());
      }
      if (event.key === STORAGE_KEYS.auth) {
        setUser(readLocalUser());
        setPharmacy(readOwnLocalPharmacy());
      }
    };

    const handleLocalUpdate = () => {
      setPharmacy(readOwnLocalPharmacy());
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(DEMO_UPDATED_EVENT, handleLocalUpdate);

    // Deferred one tick so server-rendered markup hydrates before browser
    // storage is read. This also keeps the hydration render deterministic.
    const timer = window.setTimeout(() => {
      if (!window.localStorage.getItem(STORAGE_KEYS.pharmacy)) {
        try {
          writeLocalPharmacy(readLocalPharmacy());
        } catch {
          // The demo still works in memory if browser storage is unavailable.
        }
      }

      if (cancelled) return;
      setPharmacy(readOwnLocalPharmacy());
      setUser(readLocalUser());
      setReady(true);
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(DEMO_UPDATED_EVENT, handleLocalUpdate);
    };
  }, [mode]);

  useEffect(() => {
    if (mode !== "supabase") return;

    const client = getSupabaseClient();
    if (!client) {
      const timer = window.setTimeout(() => {
        setError("Supabase is not configured.");
        setReady(true);
      }, 0);
      return () => window.clearTimeout(timer);
    }

    let cancelled = false;

    const initialize = async () => {
      try {
        const {
          data: { session },
          error: sessionError,
        } = await client.auth.getSession();
        if (sessionError) throw sessionError;

        const nextUser = toAppUser(session?.user);
        if (cancelled) return;

        setUser(nextUser);
        if (nextUser) await loadForUser(nextUser, client);
      } catch (initError) {
        if (!cancelled) setError(getErrorMessage(initError));
      } finally {
        if (!cancelled) setReady(true);
      }
    };

    void initialize();

    return () => {
      cancelled = true;
    };
  }, [mode, loadForUser]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (mode === "demo") {
        const matches =
          email.trim().toLowerCase() === DEMO_CREDENTIALS.email &&
          password === DEMO_CREDENTIALS.password;

        if (!matches) {
          return {
            error:
              "Incorrect demo email or password. Use the demo details shown on this page.",
          };
        }

        const demoUser: AppUser = {
          id: "demo-owner",
          email: DEMO_CREDENTIALS.email,
        };
        writeLocalUser(demoUser);
        setUser(demoUser);
        setPharmacy(readOwnLocalPharmacy());
        return {};
      }

      const client = getSupabaseClient();
      if (!client) return { error: "Supabase is not configured." };

      try {
        const { data, error: authError } =
          await client.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (authError) return { error: authError.message };

        const nextUser = toAppUser(data.user);
        setUser(nextUser);
        if (nextUser) await loadForUser(nextUser, client);
        return {};
      } catch (signInError) {
        return { error: getErrorMessage(signInError) };
      }
    },
    [loadForUser, mode],
  );

  const signUp = useCallback(
    async (email: string, password: string) => {
      if (mode === "demo") {
        // Browser-only account: the password is deliberately not kept.
        const localUser: AppUser = { id: LOCAL_OWNER_ID, email: email.trim() };
        writeLocalUser(localUser);
        setUser(localUser);
        setPharmacy(readOwnLocalPharmacy());
        return {};
      }

      const client = getSupabaseClient();
      if (!client) return { error: "Supabase is not configured." };

      try {
        const { data, error: authError } = await client.auth.signUp({
          email: email.trim(),
          password,
        });
        if (authError) return { error: authError.message };
        if (!data.session) return { confirmEmail: true };

        const nextUser = toAppUser(data.user);
        setUser(nextUser);
        if (nextUser) await loadForUser(nextUser, client);
        return {};
      } catch (signUpError) {
        return { error: getErrorMessage(signUpError) };
      }
    },
    [loadForUser, mode],
  );

  const signOut = useCallback(async () => {
    if (mode === "demo") {
      writeLocalUser(null);
      setUser(null);
      setPharmacy(readOwnLocalPharmacy());
      return;
    }

    const client = getSupabaseClient();
    if (client) await client.auth.signOut();
    setUser(null);
    setPharmacy(null);
    setOwnSites([]);
    setError(null);
  }, [mode]);

  const applyLocalUpdate = useCallback(
    (updater: (current: Pharmacy) => Pharmacy) => {
      const current = readLocalPharmacy();
      const next = updater(current);
      writeLocalPharmacy(next);
      setPharmacy(next);
      return next;
    },
    [],
  );

  const saveProfile = useCallback(
    async (patch: Partial<Pharmacy>) => {
      if (mode === "demo") {
        applyLocalUpdate((current) => mergeProfilePatch(current, patch));
        return;
      }

      const client = getSupabaseClient();
      if (!client || !user || !pharmacy) {
        throw new Error("Please sign in again to save changes.");
      }

      await updateSupabaseProfile(client, pharmacy.id, patch);
      await loadForUser(user, client);
    },
    [applyLocalUpdate, loadForUser, mode, pharmacy, user],
  );

  const saveMedicine = useCallback(
    async (rawInput: MedicineInput, id?: string) => {
      const input = cleanMedicineInput(rawInput);

      if (mode === "demo") {
        applyLocalUpdate((current) => {
          const now = new Date().toISOString();
          return {
            ...current,
            stockUpdatedAt: now,
            medicines: id
              ? current.medicines.map((medicine) =>
                  medicine.id === id ? { ...input, id } : medicine,
                )
              : [...current.medicines, { ...input, id: makeId() }],
          };
        });
        return;
      }

      const client = getSupabaseClient();
      if (!client || !user || !pharmacy) {
        throw new Error("Please sign in again to update stock.");
      }

      if (id) {
        await updateSupabaseMedicine(client, pharmacy.id, id, input);
      } else {
        const sortOrder = await getNextMedicineSortOrder(client, pharmacy.id);
        await insertSupabaseMedicine(client, pharmacy.id, input, sortOrder);
      }

      await loadForUser(user, client);
    },
    [applyLocalUpdate, loadForUser, mode, pharmacy, user],
  );

  const deleteMedicine = useCallback(
    async (id: string) => {
      if (mode === "demo") {
        applyLocalUpdate((current) => ({
          ...current,
          stockUpdatedAt: new Date().toISOString(),
          medicines: current.medicines.filter((medicine) => medicine.id !== id),
        }));
        return;
      }

      const client = getSupabaseClient();
      if (!client || !user || !pharmacy) {
        throw new Error("Please sign in again to update stock.");
      }

      await deleteSupabaseMedicine(client, pharmacy.id, id);
      await loadForUser(user, client);
    },
    [applyLocalUpdate, loadForUser, mode, pharmacy, user],
  );

  const importMedicines = useCallback(
    async (rawRows: StockRow[]) => {
      if (rawRows.length === 0) return;
      const rows = rawRows.map((row) => ({
        ...cleanMedicineInput(row),
        id: row.id,
      }));

      if (mode === "demo") {
        applyLocalUpdate((current) => ({
          ...current,
          stockUpdatedAt: new Date().toISOString(),
          medicines: [
            ...current.medicines.map((medicine) => {
              const row = rows.find((item) => item.id === medicine.id);
              return row ? { ...row, id: medicine.id } : medicine;
            }),
            ...rows
              .filter((row) => !row.id)
              .map((row) => ({ ...row, id: makeId() })),
          ],
        }));
        return;
      }

      const client = getSupabaseClient();
      if (!client || !user || !pharmacy) {
        throw new Error("Please sign in again to import stock.");
      }

      const firstSortOrder = await getNextMedicineSortOrder(
        client,
        pharmacy.id,
      );
      await saveSupabaseStock(
        client,
        pharmacy.id,
        rows,
        firstSortOrder,
      );
      await loadForUser(user, client);
    },
    [applyLocalUpdate, loadForUser, mode, pharmacy, user],
  );

  const uploadImage = useCallback(
    async (file: File, kind: "pharmacist" | "logo") => {
      const { blob, dataUrl } = await compressImage(
        file,
        kind === "logo" ? { maxSize: 256, type: "image/png" } : {},
      );

      if (mode === "demo") return dataUrl;

      const client = getSupabaseClient();
      if (!client || !user) {
        throw new Error("Please sign in again to upload a photo.");
      }

      return uploadSupabaseImage(client, user.id, kind, blob);
    },
    [mode, user],
  );

  const resetDemo = useCallback(async () => {
    if (mode !== "demo") return;
    const fresh = createSeedPharmacy();
    // The sample belongs to the demo owner, so switch a signed-up user to it.
    const demoUser: AppUser = {
      id: "demo-owner",
      email: DEMO_CREDENTIALS.email,
    };
    writeLocalUser(demoUser);
    setUser(demoUser);
    writeLocalPharmacy(fresh);
    setPharmacy(fresh);
  }, [mode]);

  const refresh = useCallback(async () => {
    if (mode === "demo") {
      setPharmacy(readOwnLocalPharmacy());
      return;
    }
    if (user) await loadForUser(user);
  }, [loadForUser, mode, user]);

  const value = useMemo<AppContextValue>(
    () => ({
      mode,
      ready,
      user,
      pharmacy,
      sites: mode === "demo" && pharmacy ? [pharmacy] : ownSites,
      loadingPharmacy,
      error,
      signIn,
      signUp,
      signOut,
      saveProfile,
      saveMedicine,
      deleteMedicine,
      importMedicines,
      uploadImage,
      resetDemo,
      refresh,
    }),
    [
      mode,
      ready,
      user,
      pharmacy,
      ownSites,
      loadingPharmacy,
      error,
      signIn,
      signUp,
      signOut,
      saveProfile,
      saveMedicine,
      deleteMedicine,
      importMedicines,
      uploadImage,
      resetDemo,
      refresh,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used inside an AppProvider.");
  }
  return context;
}
