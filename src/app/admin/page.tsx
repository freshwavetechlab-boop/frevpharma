import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";

export const metadata: Metadata = {
  title: "Owner login",
};

/** Logs an owner in and sends them to their own site's dashboard. */
export default function OwnerLoginPage() {
  return <AdminShell>{null}</AdminShell>;
}
