import type { Metadata } from "next";
import { StartScreen } from "@/components/design/start-screen";

export const metadata: Metadata = {
  title: "Design your pharmacy website",
};

export default function Page() {
  return <StartScreen />;
}
