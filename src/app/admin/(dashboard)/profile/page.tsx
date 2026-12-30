import type { Metadata } from "next";
import { ProfileScreen } from "@/components/admin/profile-screen";

export const instant = false;

export const metadata: Metadata = {
  title: "Pharmacy profile",
};

export default function AdminProfilePage() {
  return <ProfileScreen />;
}
