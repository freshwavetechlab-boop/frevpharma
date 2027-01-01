/** What the company's own Yes Bank merchant QR says, word for word. */
const BANK_QR =
  "upi://pay?mc=7372&pa=yespay.smessi10397301@yesbankltd&pn=FREVO TECHNOLOGIES LLP&am=0";

export const UPI_ID = "yespay.smessi10397301@yesbankltd";

/** The payment QR. With a price set, the customer's UPI app fills it in. */
export function getPayment(priceText = process.env.NEXT_PUBLIC_SITE_PRICE ?? "") {
  const price = Number(priceText);
  const amount = price > 0 ? price : null;
  return {
    link: amount ? BANK_QR.replace("am=0", `am=${amount}&cu=INR`) : BANK_QR,
    amount,
  };
}
