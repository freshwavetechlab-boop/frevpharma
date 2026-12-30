import type { Metadata } from "next";
import { OverviewScreen } from "@/components/admin/overview-screen";

// Auth is checked in the browser, so the dashboard is intentionally allowed
// to wait for the client session before rendering.
export const instant = false;

export const metadata: Metadata = {
  title: "Overview",
};

export default function AdminOverviewPage() {
  return <OverviewScreen />;
}
