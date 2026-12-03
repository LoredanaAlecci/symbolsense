import { fitWithin } from "./fit";
import { PhotoError } from "./photo-error";

/**
 * Decodes an image file and draws it, scaled down, onto a new canvas.
 *
 * Browsers apply the EXIF orientation when they draw an <img>, so the canvas
 * is always upright. The canvas starts white so transparent PNGs do not turn
 * black once encoded as JPEG. Throws PhotoError("unsupported") for files the
 * browser cannot decode, such as HEIC on desktop Chrome.
 */
export async function loadPhoto(file: Blob): Promise<HTMLCanvasElement> {
  // Some systems report HEIC files with an empty type: let decoding decide.
  if (file.type && !file.type.startsWith("image/")) {
    throw new PhotoError("unsupported");
  }

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode().catch(() => {
      throw new PhotoError("unsupported");
    });

    const { width, height } = fitWithin(image.naturalWidth, image.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) {
      throw new PhotoError("unsupported");
    }
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, width, height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}
