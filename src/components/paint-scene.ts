import { paintStrokes, type Stroke } from "@/lib/strokes";
import type { Viewport } from "@/lib/viewport";

type SceneContext = Parameters<typeof paintStrokes>[0] &
  Pick<CanvasRenderingContext2D, "setTransform" | "clearRect" | "drawImage" | "imageSmoothingQuality">;

/**
 * Clears the canvas and draws the photo and its marks through the viewport.
 * `ratio` is the device pixel ratio: the canvas backing store is that many
 * times larger than its CSS size, so the photo and marks stay sharp.
 */
export function paintScene(
  context: SceneContext,
  canvas: { width: number; height: number },
  photo: CanvasImageSource,
  strokes: readonly Stroke[],
  viewport: Viewport,
  ratio: number,
): void {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  const scale = ratio * viewport.scale;
  context.setTransform(scale, 0, 0, scale, ratio * viewport.x, ratio * viewport.y);
  context.imageSmoothingQuality = "high";
  context.drawImage(photo, 0, 0);
  paintStrokes(context, strokes);
}
