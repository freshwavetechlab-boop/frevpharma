import type { Metadata } from "next";
import { RecordsScreen } from "@/components/admin/records-screen";

export const instant = false;

export const metadata: Metadata = {
  title: "Licences and stock photos",
};

export default function AdminRecordsPage() {
  return <RecordsScreen />;
}
