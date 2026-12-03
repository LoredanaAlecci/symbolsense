import { applyGesture, isViewportEffect, type GestureEffect } from "@/lib/gestures";
import type { Point } from "@/lib/viewport";
import type { ViewportUpdate } from "./use-viewport";

interface StrokeHandlers {
  start: (point: Point) => void;
  extend: (points: readonly Point[]) => void;
  end: () => void;
  cancel: () => void;
}

export interface GestureTargets {
  update: (change: ViewportUpdate) => void;
  strokes: StrokeHandlers;
}

/**
 * Sends a gesture effect where it belongs. `points` are every position the
 * pointer went through since the last event, for smooth marks.
 */
export function runGestureEffect(
  effect: GestureEffect,
  { update, strokes }: GestureTargets,
  points: readonly Point[],
): void {
  if (isViewportEffect(effect)) {
    update((viewport, frame) => applyGesture(viewport, effect, frame));
    return;
  }
  switch (effect.type) {
    case "stroke-start":
      return strokes.start(effect.point);
    case "stroke-point":
      return strokes.extend(points);
    case "stroke-end":
      return strokes.end();
    case "stroke-cancel":
      return strokes.cancel();
  }
}
