/** Client-side cover/gallery compress — keeps API / Neon payloads small. */

/** Original file may be up to 5MB; we still compress before upload. */
export const MAX_FILE_BYTES = 5_000_000;
const MAX_DATA_URL = 220_000;
const TARGET_DATA_URL = 140_000;

function sizeMb(bytes: number) {
  return (bytes / 1_000_000).toFixed(1);
}

export async function readListingImageFile(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please choose a JPG, PNG, or WebP image.");
  }
  if (/heic|heif/i.test(file.type) || /\.heic$/i.test(file.name)) {
    throw new Error(
      "HEIC photos are not supported. Export as JPG in your gallery, then upload."
    );
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(
      `This image is too large (${sizeMb(file.size)}MB). Please upload a smaller photo under 5MB.`
    );
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("Could not read that image. Try a JPG or PNG under 5MB.");
  }

  const maxEdge = 640;
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  let w = Math.max(1, Math.round(bitmap.width * scale));
  let h = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Could not process image on this device.");
  }

  let quality = 0.68;
  let dataUrl = "";

  for (let attempt = 0; attempt < 6; attempt++) {
    canvas.width = w;
    canvas.height = h;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bitmap, 0, 0, w, h);
    dataUrl = canvas.toDataURL("image/jpeg", quality);
    if (dataUrl.length <= TARGET_DATA_URL) break;
    if (quality > 0.42) {
      quality -= 0.08;
      continue;
    }
    // Shrink dimensions further if quality floor still too big.
    w = Math.max(160, Math.round(w * 0.82));
    h = Math.max(160, Math.round(h * 0.82));
    quality = 0.58;
  }

  bitmap.close();

  if (!dataUrl.startsWith("data:image/")) {
    throw new Error("Image compress failed. Try another photo.");
  }
  if (dataUrl.length > MAX_DATA_URL) {
    throw new Error(
      "This image is still too large after compress. Please upload a smaller / clearer photo under 5MB."
    );
  }
  return dataUrl;
}
