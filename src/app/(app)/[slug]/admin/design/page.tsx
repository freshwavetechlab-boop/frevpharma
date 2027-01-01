import type { Metadata } from "next";
import { DesignScreen } from "@/components/admin/design-screen";

export const instant = false;

export const metadata: Metadata = {
  title: "Website design",
};

export default function AdminDesignPage() {
  return <DesignScreen />;
}
