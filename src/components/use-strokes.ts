"use client";

import { useCallback, useRef, useState } from "react";
import {
  extendStroke,
  finishStroke,
  startStroke,
  type DraftStroke,
  type Stroke,
} from "@/lib/strokes";
import type { Frame, Point, Viewport } from "@/lib/viewport";

/**
 * The marks on the photo. They live in refs so drawing never re-renders
 * React; only the number of finished marks is state, for Undo and Clear.
 */
export function useStrokes(initialStrokes: readonly Stroke[] = []) {
  const strokesRef = useRef<readonly Stroke[]>(initialStrokes);
  const draftRef = useRef<DraftStroke | null>(null);
  const [count, setCount] = useState(initialStrokes.length);

  const commit = useCallback((strokes: readonly Stroke[]) => {
    strokesRef.current = strokes;
    setCount(strokes.length);
  }, []);

  const visibleStrokes = useCallback((): readonly Stroke[] => {
    const draft = draftRef.current;
    return draft ? [...strokesRef.current, draft.stroke] : strokesRef.current;
  }, []);

  const start = useCallback((point: Point, viewport: Viewport, frame: Frame) => {
    draftRef.current = startStroke(point, viewport, frame.image);
  }, []);

  const extend = useCallback((points: readonly Point[], viewport: Viewport) => {
    if (draftRef.current) draftRef.current = extendStroke(draftRef.current, points, viewport);
  }, []);

  const end = useCallback(() => {
    const stroke = draftRef.current && finishStroke(draftRef.current);
    draftRef.current = null;
    if (stroke) commit([...strokesRef.current, stroke]);
  }, [commit]);

  const cancel = useCallback(() => {
    draftRef.current = null;
  }, []);

  const finishedStrokes = useCallback(() => strokesRef.current, []);

  const undo = useCallback(() => commit(strokesRef.current.slice(0, -1)), [commit]);
  const clear = useCallback(() => commit([]), [commit]);

  return { count, visibleStrokes, finishedStrokes, start, extend, end, cancel, undo, clear };
}
