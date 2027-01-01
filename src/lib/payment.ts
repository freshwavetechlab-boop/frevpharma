/** What the company's own Yes Bank merchant QR says, word for word. */
const BANK_QR =
  "upi://pay?mc=7372&pa=yespay.smessi10397301@yesbankltd&pn=FREVO TECHNOLOGIES LLP&am=0";

export const UPI_ID = "yespay.smessi10397301@yesbankltd";

/** Fills in the amount field, once there is a fixed price. */
export const SITE_PRICE = process.env.NEXT_PUBLIC_SITE_PRICE ?? "";

/** The payment QR. With an amount, the customer's UPI app fills it in. */
export function getPaymentLink(amount: number | null) {
  return amount && amount > 0
    ? BANK_QR.replace("am=0", `am=${amount.toFixed(2)}&cu=INR`)
    : BANK_QR;
}
