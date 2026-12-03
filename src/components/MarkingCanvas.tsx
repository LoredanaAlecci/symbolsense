"use client";

import { MarkingToolbar } from "./MarkingToolbar";
import { useMarking } from "./use-marking";
import { ZoomControls } from "./ZoomControls";

interface MarkingCanvasProps {
  photo: HTMLCanvasElement;
}

/** The photo, full width: circle a symbol with one finger, zoom with two. */
export function MarkingCanvas({ photo }: MarkingCanvasProps) {
  const { containerRef, canvasRef, zoomBy, fit, markCount, undo, clear } = useMarking(photo);

  return (
    <div className="flex w-full flex-col gap-4">
      <div
        ref={containerRef}
        className="relative h-[65svh] w-full touch-none overflow-hidden overscroll-contain rounded-xl bg-zinc-100 select-none [-webkit-touch-callout:none] dark:bg-zinc-900"
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Your photo. Circle a symbol with one finger. Pinch with two fingers to zoom."
          className="absolute inset-0 h-full w-full cursor-crosshair"
        />
        <ZoomControls onZoom={zoomBy} onFit={fit} />
      </div>
      <MarkingToolbar markCount={markCount} onUndo={undo} onClear={clear} />
    </div>
  );
}
