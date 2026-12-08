import { useMessages } from "./use-messages";
const ZOOM_STEP = 1.5;

interface ZoomControlsProps {
  onZoom: (factor: number) => void;
  onFit: () => void;
}

const buttonClass =
  "focus-ring flex h-11 min-w-11 items-center justify-center rounded-full bg-background/90 px-3 text-lg font-medium text-foreground shadow-md backdrop-blur";

/** Zoom buttons: the keyboard and mouse alternative to pinching. */
export function ZoomControls({ onZoom, onFit }: ZoomControlsProps) {
  const t = useMessages().marking;
  return (
    <div role="group" aria-label={t.zoom} className="absolute right-3 bottom-3 flex gap-2">
      <button type="button" className={buttonClass} aria-label={t.zoomOut} onClick={() => onZoom(1 / ZOOM_STEP)}>
        −
      </button>
      <button type="button" className={buttonClass} aria-label={t.zoomIn} onClick={() => onZoom(ZOOM_STEP)}>
        +
      </button>
      <button type="button" className={`${buttonClass} text-sm`} aria-label={t.fitLabel} onClick={onFit}>
        {t.fit}
      </button>
    </div>
  );
}
