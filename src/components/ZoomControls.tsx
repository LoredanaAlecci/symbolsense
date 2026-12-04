const ZOOM_STEP = 1.5;

interface ZoomControlsProps {
  onZoom: (factor: number) => void;
  onFit: () => void;
}

const buttonClass =
  "focus-ring flex h-11 min-w-11 items-center justify-center rounded-full bg-background/90 px-3 text-lg font-medium text-foreground shadow-md backdrop-blur";

/** Zoom buttons: the keyboard and mouse alternative to pinching. */
export function ZoomControls({ onZoom, onFit }: ZoomControlsProps) {
  return (
    <div role="group" aria-label="Zoom" className="absolute right-3 bottom-3 flex gap-2">
      <button type="button" className={buttonClass} aria-label="Zoom out" onClick={() => onZoom(1 / ZOOM_STEP)}>
        −
      </button>
      <button type="button" className={buttonClass} aria-label="Zoom in" onClick={() => onZoom(ZOOM_STEP)}>
        +
      </button>
      <button type="button" className={`${buttonClass} text-sm`} aria-label="Fit photo to screen" onClick={onFit}>
        Fit
      </button>
    </div>
  );
}
