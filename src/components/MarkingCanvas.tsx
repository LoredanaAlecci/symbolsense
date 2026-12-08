"use client";

import type { RefObject } from "react";
import { ZoomControls } from "./ZoomControls";
import { useMessages } from "./use-messages";

interface MarkingCanvasProps {
  containerRef: RefObject<HTMLDivElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  zoomBy: (factor: number) => void;
  fit: () => void;
}

/** The photo, full width: circle a symbol with one finger, zoom with two. */
export function MarkingCanvas({ containerRef, canvasRef, zoomBy, fit }: MarkingCanvasProps) {
  const t = useMessages().marking;
  return (
    <div
      ref={containerRef}
      className="relative h-[50svh] w-full shrink-0 touch-none overflow-hidden overscroll-contain rounded-xl bg-surface select-none [-webkit-touch-callout:none]"
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={t.canvas}
        className="absolute inset-0 h-full w-full cursor-crosshair"
      />
      <ZoomControls onZoom={zoomBy} onFit={fit} />
    </div>
  );
}
