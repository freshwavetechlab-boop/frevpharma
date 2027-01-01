import type { Metadata } from "next";
import { TeamScreen } from "@/components/team/team-screen";

export const metadata: Metadata = {
  title: "Team",
  robots: { index: false },
};

export default function Page() {
  return <TeamScreen />;
}
