import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { FullPageLoader } from "@/components/ui/loader";

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<FullPageLoader label="Opening the dashboard…" />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
