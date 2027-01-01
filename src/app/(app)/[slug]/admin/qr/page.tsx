import type { Metadata } from "next";
import { QrPosterScreen } from "@/components/admin/qr-poster-screen";

export const instant = false;

export const metadata: Metadata = {
  title: "QR poster",
};

export default function AdminQrPage() {
  return <QrPosterScreen />;
}
