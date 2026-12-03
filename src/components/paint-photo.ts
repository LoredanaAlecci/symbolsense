import type { Viewport } from "@/lib/viewport";

type PaintContext = Pick<
  CanvasRenderingContext2D,
  "setTransform" | "clearRect" | "drawImage" | "imageSmoothingQuality"
>;

/**
 * Clears the canvas and draws the photo through the viewport. `ratio` is the
 * device pixel ratio: the canvas backing store is that many times larger
 * than its CSS size, so lines and text stay sharp.
 */
export function paintPhoto(
  context: PaintContext,
  canvas: { width: number; height: number },
  photo: CanvasImageSource,
  viewport: Viewport,
  ratio: number,
): void {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  const scale = ratio * viewport.scale;
  context.setTransform(scale, 0, 0, scale, ratio * viewport.x, ratio * viewport.y);
  context.imageSmoothingQuality = "high";
  context.drawImage(photo, 0, 0);
}
