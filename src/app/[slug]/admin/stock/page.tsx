import type { Metadata } from "next";
import { StockManager } from "@/components/admin/stock-manager";

export const instant = false;

export const metadata: Metadata = {
  title: "Medicine stock",
};

export default function AdminStockPage() {
  return <StockManager />;
}
