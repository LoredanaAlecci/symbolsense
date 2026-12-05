"use client";

import { useCallback, useMemo } from "react";
import type { Stroke } from "@/lib/strokes";
import type { Point } from "@/lib/viewport";
import type { GestureTargets } from "./run-gesture-effect";
import { useCanvasGestures } from "./use-canvas-gestures";
import { useStrokes } from "./use-strokes";
import { useViewport } from "./use-viewport";

/** The photo canvas with zoom, pan and red marks, wired together. */
export function useMarking(photo: HTMLCanvasElement, initialStrokes?: readonly Stroke[]) {
  const strokes = useStrokes(initialStrokes);
  const { containerRef, canvasRef, update, zoomBy, fit, withView, requestDraw } = useViewport(
    photo,
    strokes.visibleStrokes,
  );
  const { start, extend, end, cancel } = strokes;

  const targets = useMemo<GestureTargets>(
    () => ({
      update,
      strokes: {
        start: (point: Point) => {
          withView((viewport, frame) => start(point, viewport, frame));
          requestDraw();
        },
        extend: (points: readonly Point[]) => {
          withView((viewport) => extend(points, viewport));
          requestDraw();
        },
        end: () => {
          end();
          requestDraw();
        },
        cancel: () => {
          cancel();
          requestDraw();
        },
      },
    }),
    [update, withView, requestDraw, start, extend, end, cancel],
  );
  useCanvasGestures(canvasRef, targets);

  const { undo: undoStroke, clear: clearStrokes } = strokes;
  const undo = useCallback(() => {
    undoStroke();
    requestDraw();
  }, [undoStroke, requestDraw]);
  const clear = useCallback(() => {
    clearStrokes();
    requestDraw();
  }, [clearStrokes, requestDraw]);

  return {
    containerRef,
    canvasRef,
    zoomBy,
    fit,
    markCount: strokes.count,
    getStrokes: strokes.finishedStrokes,
    undo,
    clear,
  };
}
