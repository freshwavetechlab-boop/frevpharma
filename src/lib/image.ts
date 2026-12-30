export interface CompressedImage {
  dataUrl: string;
  blob: Blob;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("This image could not be read."));
    image.src = src;
  });
}

/**
 * Resize and re-encode an image so it is small enough for demo
 * browser storage and quick uploads to Supabase Storage.
 */
export async function compressImage(
  file: File,
  options: {
    maxSize?: number;
    quality?: number;
    /** PNG keeps transparency, for logos. */
    type?: "image/jpeg" | "image/png";
    maxMegabytes?: number;
  } = {},
): Promise<CompressedImage> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please choose an image file (JPG, PNG or WebP).");
  }
  const {
    maxSize = 720,
    quality = 0.82,
    type = "image/jpeg",
    maxMegabytes = 5,
  } = options;
  if (file.size > maxMegabytes * 1024 * 1024) {
    throw new Error(`Please choose an image smaller than ${maxMegabytes} MB.`);
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const image = await loadImage(objectUrl);
    const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image processing is not supported here.");

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) =>
          result
            ? resolve(result)
            : reject(new Error("The image could not be processed.")),
        type,
        quality,
      );
    });

    return { blob, dataUrl: canvas.toDataURL(type, quality) };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
