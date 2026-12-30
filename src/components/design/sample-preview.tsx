"use client";

import { useSyncExternalStore } from "react";
import { createSeedPharmacy } from "@/lib/seed";
import { DesignPreview } from "./design-preview";

const subscribe = () => () => {};

/** The example site on the landing page; drawn in the browser as it uses today's date. */
export function SamplePreview({ className }: { className?: string }) {
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return mounted ? (
    <DesignPreview
      pharmacy={createSeedPharmacy()}
      className={className}
      zoom="[zoom:0.6] lg:[zoom:0.45]"
    />
  ) : (
    <div className={className} />
  );
}
