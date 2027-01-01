import type { Metadata } from "next";
import { Suspense } from "react";
import { PasswordScreen } from "@/components/admin/password-screen";

export const metadata: Metadata = {
  title: "Set your password",
  robots: { index: false },
  // The address holds a one-time token.
  referrer: "no-referrer",
};

export default function Page() {
  return (
    <Suspense>
      <PasswordScreen />
    </Suspense>
  );
}
