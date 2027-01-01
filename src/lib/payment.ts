import { COMPANY } from "./constants.ts";

export interface Payment {
  /** What the QR code encodes; also works as a tap target on a phone. */
  link: string;
  upiId: string;
  amount: number | null;
}

/**
 * The payment QR shown in "Make it yours". Null until a valid UPI ID is set,
 * so nobody can ever pay a made-up account.
 */
export function getPayment(
  slug: string,
  config = {
    upiId: process.env.NEXT_PUBLIC_UPI_ID ?? "",
    price: process.env.NEXT_PUBLIC_SITE_PRICE ?? "",
  },
): Payment | null {
  const upiId = config.upiId.trim();
  const price = Number(config.price);
  const amount = config.price.trim() && price > 0 ? price : null;

  if (!/^[\w.-]+@[a-zA-Z0-9.-]+$/.test(upiId)) return null;

  const params = [
    `pa=${upiId}`,
    `pn=${encodeURIComponent(COMPANY.name)}`,
    `tn=${encodeURIComponent(`FrevoPharma ${slug}`)}`,
    "cu=INR",
    ...(amount ? [`am=${amount}`] : []),
  ];
  return { link: `upi://pay?${params.join("&")}`, upiId, amount };
}
