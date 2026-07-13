/**
 * Resizes + re-encodes an image entirely in the browser before it's ever
 * uploaded. This is the real "works on 2G" mechanism for this app — the
 * model can be as accurate as it wants, it doesn't matter if a farmer's
 * connection times out sending a 4MB phone photo. We do the opposite: get a
 * photo that's cropped-tight and small enough to survive a bad connection.
 *
 * Strategy: downscale to a max dimension, encode as WebP, and if it's still
 * over budget, step the quality down and retry rather than failing outright.
 */

const MAX_DIMENSION = 800; // px, long edge — plenty for a leaf close-up, no more
const TARGET_BYTES = 150_000; // ~150KB — comfortably survives a slow/flaky connection
const QUALITY_STEPS = [0.8, 0.65, 0.5, 0.35, 0.2];

export interface CompressedImage {
  blob: Blob;
  width: number;
  height: number;
  bytes: number;
}

export async function compressImage(file: File): Promise<CompressedImage> {
  const bitmap = await createImageBitmap(file);

  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  ctx.drawImage(bitmap, 0, 0, width, height);

  for (const quality of QUALITY_STEPS) {
    const blob = await canvasToBlob(canvas, quality);
    if (blob.size <= TARGET_BYTES) {
      return { blob, width, height, bytes: blob.size };
    }
  }

  // Even the lowest quality step didn't hit budget (e.g. a very busy/high-
  // detail image) — return it anyway rather than blocking the farmer
  // entirely. The backend's own 500KB hard cap is the real safety net.
  const fallback = await canvasToBlob(canvas, QUALITY_STEPS[QUALITY_STEPS.length - 1]);
  return { blob: fallback, width, height, bytes: fallback.size };
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("toBlob returned null"))),
      "image/webp",
      quality
    );
  });
}
