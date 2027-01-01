import type { Metadata } from "next";
import { LoginScreen } from "@/components/admin/login-screen";

export const metadata: Metadata = {
  title: "Create your login",
};

export default function SignupPage() {
  return <LoginScreen signup />;
}
