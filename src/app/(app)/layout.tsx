import { preconnect } from "react-dom";
import { AppProvider } from "@/components/providers/app-provider";

/**
 * Pages that read or save pharmacy data. The home and terms pages sit outside,
 * so they don't download the login and database code.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const database = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (database) preconnect(database, { crossOrigin: "anonymous" });
  return <AppProvider>{children}</AppProvider>;
}
