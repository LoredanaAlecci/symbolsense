"use client";

import { useCallback, useEffect, useRef } from "react";
import { fitViewport, resizeViewport, zoomAt, type Frame, type Viewport } from "@/lib/viewport";
import type { Stroke } from "@/lib/strokes";
import { paintScene } from "./paint-scene";

export type ViewportUpdate = (viewport: Viewport, frame: Frame) => Viewport;

const pixelRatio = () => window.devicePixelRatio || 1;

/**
 * Draws `photo` and its marks on a canvas that fills its container, through
 * a zoomable viewport. The viewport lives in a ref and is redrawn at most
 * once per frame, so gestures never re-render React.
 */
export function useViewport(photo: HTMLCanvasElement, strokes: () => readonly Stroke[]) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewportRef = useRef<Viewport | null>(null);
  const frameRef = useRef<Frame | null>(null);
  const drawRequestRef = useRef(0);

  const draw = useCallback(() => {
    drawRequestRef.current = 0;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (context && viewportRef.current) {
      paintScene(context, context.canvas, photo, strokes(), viewportRef.current, pixelRatio());
    }
  }, [photo, strokes]);

  const requestDraw = useCallback(() => {
    if (!drawRequestRef.current) {
      drawRequestRef.current = requestAnimationFrame(draw);
    }
  }, [draw]);

  const update = useCallback(
    (change: ViewportUpdate) => {
      const viewport = viewportRef.current;
      const frame = frameRef.current;
      if (!viewport || !frame) return;
      viewportRef.current = change(viewport, frame);
      requestDraw();
    },
    [requestDraw],
  );

  // Size the canvas backing store to its container.
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    viewportRef.current = null;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width * height === 0) return;
      canvas.width = Math.round(width * pixelRatio());
      canvas.height = Math.round(height * pixelRatio());

      const frame: Frame = { image: { width: photo.width, height: photo.height }, view: { width, height } };
      frameRef.current = frame;
      viewportRef.current = resizeViewport(viewportRef.current, frame);
      draw();
    });
    observer.observe(container);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(drawRequestRef.current);
      drawRequestRef.current = 0;
    };
  }, [photo, draw]);

  const zoomBy = useCallback(
    (factor: number) =>
      update((viewport, frame) =>
        zoomAt(viewport, factor, { x: frame.view.width / 2, y: frame.view.height / 2 }, frame),
      ),
    [update],
  );

  const fit = useCallback(() => update((_viewport, frame) => fitViewport(frame)), [update]);

  /** Runs `use` with the current viewport and frame, once the canvas has been measured. */
  const withView = useCallback((use: (viewport: Viewport, frame: Frame) => void) => {
    if (viewportRef.current && frameRef.current) use(viewportRef.current, frameRef.current);
  }, []);

  return { containerRef, canvasRef, update, zoomBy, fit, withView, requestDraw };
}
