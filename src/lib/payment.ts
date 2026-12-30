import { COMPANY } from "./constants.ts";

export interface Payment {
  kind: "upi" | "whatsapp";
  /** What the QR code encodes; also works as a tap target on a phone. */
  link: string;
  upiId: string;
  amount: number | null;
}

/**
 * The QR shown in "Make it yours". Without a UPI ID it opens the company's
 * WhatsApp, so nobody can ever pay a made-up account.
 */
export function getPayment(
  slug: string,
  config = {
    upiId: process.env.NEXT_PUBLIC_UPI_ID ?? "",
    price: process.env.NEXT_PUBLIC_SITE_PRICE ?? "",
  },
): Payment {
  const upiId = config.upiId.trim();
  const price = Number(config.price);
  const amount = config.price.trim() && price > 0 ? price : null;

  if (!/^[\w.-]+@[a-zA-Z0-9.-]+$/.test(upiId)) {
    const text = `Hello ${COMPANY.shortName}, I designed a pharmacy website (${slug}) and want to make it mine.`;
    return {
      kind: "whatsapp",
      link: `https://wa.me/${COMPANY.whatsapp}?text=${encodeURIComponent(text)}`,
      upiId: "",
      amount,
    };
  }

  const params = [
    `pa=${upiId}`,
    `pn=${encodeURIComponent(COMPANY.name)}`,
    `tn=${encodeURIComponent(`FrevoPharma ${slug}`)}`,
    "cu=INR",
    ...(amount ? [`am=${amount}`] : []),
  ];
  return { kind: "upi", link: `upi://pay?${params.join("&")}`, upiId, amount };
}
