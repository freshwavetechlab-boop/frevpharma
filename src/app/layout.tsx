import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import inter from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2";
import "@fontsource-variable/inter";
import "@fontsource-variable/noto-sans-devanagari";
import "./globals.css";
import { LanguageProvider } from "@/components/providers/language-provider";
import { ToastProvider } from "@/components/providers/toast-provider";

// The public page sets its own document title from the pharmacy name once
// loaded, so the root only defines the suffix template for admin pages. A
// default title is intentionally omitted: if present, Next renders it on the
// public route and takes precedence over the page's own <title>. The cast is
// needed because the Metadata type requires `default` or `absolute` even
// though Next's docs and runtime support a template-only object.
const titleTemplate = {
  template: "%s · FrevPharma",
} as Metadata["title"];

export const metadata: Metadata = {
  title: titleTemplate,
  description:
    "A simple public information page for a pharmacy: drug licence, registered pharmacist and weekly medicine stock.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#101c46",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Otherwise the browser finds the font only after the stylesheet.
  preload(inter, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    <html lang="en">
      <body>
        <LanguageProvider>
          <ToastProvider>{children}</ToastProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
