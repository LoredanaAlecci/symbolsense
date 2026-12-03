/**
 * Red marks drawn over the photo. Points are stored in image pixels, so a
 * mark stays on the same symbol whatever the zoom, and can later be drawn
 * onto the image that is sent to the AI.
 */
import type { Point, Viewport } from "./viewport";

export const MARK_COLOR = "#ff1f1f";

/** Width the mark should look on screen when drawn, in CSS pixels. */
const SCREEN_WIDTH = 5;
/** Mark width limits, as a share of the photo's longest side. */
const MIN_WIDTH_SHARE = 0.003;
const MAX_WIDTH_SHARE = 0.008;
/** Marks shorter than this on screen are treated as accidental taps. */
const MIN_SCREEN_LENGTH = 10;

export interface Stroke {
  points: readonly Point[];
  width: number;
}

/** A mark being drawn, with what is needed to tell it apart from a tap. */
export interface DraftStroke {
  stroke: Stroke;
  lastScreenPoint: Point;
  screenLength: number;
}

interface Size {
  width: number;
  height: number;
}

export function toImagePoint(viewport: Viewport, point: Point): Point {
  return {
    x: (point.x - viewport.x) / viewport.scale,
    y: (point.y - viewport.y) / viewport.scale,
  };
}

/**
 * Width in image pixels for a mark drawn at `scale`: thin enough to circle
 * a small symbol when zoomed in, always thick enough for the AI to see.
 */
export function strokeWidthAt(scale: number, image: Size): number {
  const longSide = Math.max(image.width, image.height);
  const width = SCREEN_WIDTH / scale;
  return Math.min(longSide * MAX_WIDTH_SHARE, Math.max(longSide * MIN_WIDTH_SHARE, width));
}

export function startStroke(screenPoint: Point, viewport: Viewport, image: Size): DraftStroke {
  return {
    stroke: { points: [toImagePoint(viewport, screenPoint)], width: strokeWidthAt(viewport.scale, image) },
    lastScreenPoint: screenPoint,
    screenLength: 0,
  };
}

export function extendStroke(draft: DraftStroke, screenPoints: readonly Point[], viewport: Viewport): DraftStroke {
  let { lastScreenPoint, screenLength } = draft;
  for (const point of screenPoints) {
    screenLength += Math.hypot(point.x - lastScreenPoint.x, point.y - lastScreenPoint.y);
    lastScreenPoint = point;
  }
  const added = screenPoints.map((point) => toImagePoint(viewport, point));
  return {
    stroke: { ...draft.stroke, points: [...draft.stroke.points, ...added] },
    lastScreenPoint,
    screenLength,
  };
}

/** The finished mark, or null when it was too short to be anything but a tap. */
export function finishStroke(draft: DraftStroke): Stroke | null {
  return draft.screenLength >= MIN_SCREEN_LENGTH ? draft.stroke : null;
}

type StrokeContext = Pick<
  CanvasRenderingContext2D,
  "beginPath" | "moveTo" | "lineTo" | "stroke" | "strokeStyle" | "lineWidth" | "lineCap" | "lineJoin"
>;

/** Draws marks in image coordinates: the context must already map image pixels. */
export function paintStrokes(context: StrokeContext, strokes: readonly Stroke[]): void {
  context.strokeStyle = MARK_COLOR;
  context.lineCap = "round";
  context.lineJoin = "round";
  for (const { points, width } of strokes) {
    const [first, ...rest] = points;
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(first.x, first.y);
    for (const point of rest) context.lineTo(point.x, point.y);
    context.stroke();
  }
}
