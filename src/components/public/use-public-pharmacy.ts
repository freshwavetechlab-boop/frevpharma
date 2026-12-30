"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useApp } from "@/components/providers/app-provider";
import { fetchSupabasePublicPharmacy } from "@/lib/data/supabase";
import { createSeedPharmacy } from "@/lib/seed";
import { getSupabaseClient } from "@/lib/supabase/client";
import type { Pharmacy } from "@/lib/types";

interface Result {
  pharmacy: Pharmacy | null;
  error: string | null;
}

/** Loads the site at /<slug>, whoever is signed in. */
export function usePublicPharmacy(slug: string) {
  const { mode, ready, user, pharmacy: own } = useApp();
  const [result, setResult] = useState<Result | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const client = getSupabaseClient();
    if (mode !== "supabase" || !client) return;

    let cancelled = false;
    fetchSupabasePublicPharmacy(client, slug)
      .then((pharmacy) => ({ pharmacy, error: null }))
      .catch((error: unknown) => ({
        pharmacy: null,
        error: error instanceof Error ? error.message : "Could not load this page.",
      }))
      .then((next) => {
        if (!cancelled) setResult(next);
      });

    return () => {
      cancelled = true;
    };
  }, [attempt, mode, slug]);

  // Demo mode only knows the sample site and the one made in this browser.
  const local = useMemo(() => {
    if (mode !== "demo" || !ready) return null;
    if (own?.slug === slug) {
      return (own.isPublished && !own.paused) || user ? own : null;
    }
    return slug === "demo" ? createSeedPharmacy() : null;
  }, [mode, own, ready, slug, user]);

  const retry = useCallback(() => {
    setResult(null);
    setAttempt((current) => current + 1);
  }, []);

  return mode === "demo"
    ? { ready, pharmacy: local, error: null, retry }
    : {
        ready: result !== null,
        pharmacy: result?.pharmacy ?? null,
        error: result?.error ?? null,
        retry,
      };
}
