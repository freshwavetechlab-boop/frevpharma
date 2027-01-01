import type { Metadata } from "next";
import { RegisterScreen } from "@/components/design/register-screen";

export const metadata: Metadata = {
  title: "New user registration",
};

export default function RegisterPage() {
  return <RegisterScreen />;
}
