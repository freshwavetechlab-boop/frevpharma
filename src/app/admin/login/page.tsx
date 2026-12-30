import type { Metadata } from "next";
import { LoginScreen } from "@/components/admin/login-screen";

export const metadata: Metadata = {
  title: "Owner login",
};

export default function AdminLoginPage() {
  return <LoginScreen />;
}
