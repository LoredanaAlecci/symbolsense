import { paintStrokes, type Stroke } from "@/lib/strokes";

type MarkContext = Parameters<typeof paintStrokes>[0] & Pick<CanvasRenderingContext2D, "drawImage">;

/** Draws the photo and its marks at full size: marks are already in image pixels. */
export function drawMarkedPhoto(context: MarkContext, photo: CanvasImageSource, strokes: readonly Stroke[]): void {
  context.drawImage(photo, 0, 0);
  paintStrokes(context, strokes);
}

/** A copy of the photo with the red marks drawn on it: the image sent to the AI. */
export function markPhoto(photo: HTMLCanvasElement, strokes: readonly Stroke[]): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = photo.width;
  canvas.height = photo.height;
  const context = canvas.getContext("2d");
  if (context) drawMarkedPhoto(context, photo, strokes);
  return canvas;
}
