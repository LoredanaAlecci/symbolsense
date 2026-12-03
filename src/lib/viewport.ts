/**
 * Zoom and pan math for showing an image inside a view.
 *
 * A viewport maps image pixels to view pixels: the image point (u, v) is
 * drawn at (u * scale + x, v * scale + y). All functions are pure.
 */

export interface Point {
  x: number;
  y: number;
}

interface Size {
  width: number;
  height: number;
}

export interface Viewport {
  scale: number;
  x: number;
  y: number;
}

/** The image being shown and the view it is shown in. */
export interface Frame {
  image: Size;
  view: Size;
}

export type PointerPair = readonly [Point, Point];

/** How far beyond "fit to view" the user can zoom in. */
export const MAX_ZOOM = 6;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function fitScale({ image, view }: Frame): number {
  return Math.min(view.width / image.width, view.height / image.height);
}

/** The whole image, centred in the view. Also the furthest the user can zoom out. */
export function fitViewport(frame: Frame): Viewport {
  const scale = fitScale(frame);
  return {
    scale,
    x: (frame.view.width - frame.image.width * scale) / 2,
    y: (frame.view.height - frame.image.height * scale) / 2,
  };
}

// Centres content smaller than the view; otherwise keeps the view covered.
function clampOffset(offset: number, content: number, view: number): number {
  return content <= view ? (view - content) / 2 : clamp(offset, view - content, 0);
}

/** Keeps the zoom between "fit" and MAX_ZOOM, and the image from leaving gaps. */
export function clampViewport(viewport: Viewport, frame: Frame): Viewport {
  const minScale = fitScale(frame);
  const scale = clamp(viewport.scale, minScale, minScale * MAX_ZOOM);
  return {
    scale,
    x: clampOffset(viewport.x, frame.image.width * scale, frame.view.width),
    y: clampOffset(viewport.y, frame.image.height * scale, frame.view.height),
  };
}

// Scales around `focus` so the image point under it stays put. Not clamped.
function scaleAround(viewport: Viewport, factor: number, focus: Point): Viewport {
  return {
    scale: viewport.scale * factor,
    x: focus.x - (focus.x - viewport.x) * factor,
    y: focus.y - (focus.y - viewport.y) * factor,
  };
}

/** Zooms by `factor` keeping the image point under `focus` in place. */
export function zoomAt(viewport: Viewport, factor: number, focus: Point, frame: Frame): Viewport {
  const minScale = fitScale(frame);
  const scale = clamp(viewport.scale * factor, minScale, minScale * MAX_ZOOM);
  return clampViewport(scaleAround(viewport, scale / viewport.scale, focus), frame);
}

/** Moves the image by (dx, dy) view pixels. */
export function panBy(viewport: Viewport, dx: number, dy: number, frame: Frame): Viewport {
  return clampViewport({ ...viewport, x: viewport.x + dx, y: viewport.y + dy }, frame);
}

function midpoint([a, b]: PointerPair): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function distance([a, b]: PointerPair): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Applies one step of a two-finger gesture: spreading the fingers zooms
 * around their midpoint, and moving the midpoint pans.
 */
export function pinch(
  viewport: Viewport,
  before: PointerPair,
  after: PointerPair,
  frame: Frame,
): Viewport {
  const startDistance = distance(before);
  const factor = startDistance > 0 ? distance(after) / startDistance : 1;
  const from = midpoint(before);
  const to = midpoint(after);
  const zoomed = zoomAt(viewport, factor, from, frame);
  return panBy(zoomed, to.x - from.x, to.y - from.y, frame);
}

/**
 * The viewport after the view is resized: fits the image the first time,
 * and afterwards only clamps, so the zoom survives the mobile address bar
 * showing or hiding.
 */
export function resizeViewport(current: Viewport | null, frame: Frame): Viewport {
  return current ? clampViewport(current, frame) : fitViewport(frame);
}
