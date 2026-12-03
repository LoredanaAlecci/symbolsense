import { decodedByteLength, MAX_IMAGE_BYTES } from "@/lib/schemas";
import { PhotoError } from "./photo-error";

// A 1600 px JPEG is far below the API limit; the lower quality is a safety net.
const JPEG_QUALITIES = [0.85, 0.7];

/** Encodes a canvas as a JPEG data URL that fits within the API size limit. */
export function toJpegDataUrl(canvas: HTMLCanvasElement): string {
  for (const quality of JPEG_QUALITIES) {
    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    if (decodedByteLength(dataUrl) <= MAX_IMAGE_BYTES) {
      return dataUrl;
    }
  }
  throw new PhotoError("too_large");
}
