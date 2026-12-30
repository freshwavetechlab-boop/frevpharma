"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function useQrDataUrl(
  value: string,
  options: { width?: number; dark?: string; light?: string } = {},
) {
  const { width = 520, dark = "#0b1433", light = "#ffffff" } = options;
  const [dataUrl, setDataUrl] = useState("");

  useEffect(() => {
    let cancelled = false;

    if (!value) {
      const reset = window.setTimeout(() => setDataUrl(""), 0);
      return () => window.clearTimeout(reset);
    }

    QRCode.toDataURL(value, {
      width,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark, light },
    })
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setDataUrl("");
      });

    return () => {
      cancelled = true;
    };
  }, [dark, light, value, width]);

  return dataUrl;
}
