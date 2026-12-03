"use client";

import { useViewport } from "./use-viewport";
import { useViewportGestures } from "./use-viewport-gestures";
import { ZoomControls } from "./ZoomControls";

interface MarkingCanvasProps {
  photo: HTMLCanvasElement;
}

/** The photo, full width, with pinch zoom and pan. Drawing comes in a later step. */
export function MarkingCanvas({ photo }: MarkingCanvasProps) {
  const { containerRef, canvasRef, update, zoomBy, fit } = useViewport(photo);
  useViewportGestures(canvasRef, update);

  return (
    <div
      ref={containerRef}
      className="relative h-[65svh] w-full touch-none overflow-hidden overscroll-contain rounded-xl bg-zinc-100 select-none [-webkit-touch-callout:none] dark:bg-zinc-900"
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Your photo. Pinch with two fingers or use the zoom buttons to zoom."
        className="absolute inset-0 h-full w-full"
      />
      <ZoomControls onZoom={zoomBy} onFit={fit} />
    </div>
  );
}
