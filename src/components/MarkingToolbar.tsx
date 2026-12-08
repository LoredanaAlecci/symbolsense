import { useMessages } from "./use-messages";
interface MarkingToolbarProps {
  markCount: number;
  onUndo: () => void;
  onClear: () => void;
}

const buttonClass =
  "focus-ring h-11 cursor-pointer rounded-full border border-border px-4 text-sm font-medium disabled:cursor-default disabled:opacity-40";

/** Undo and Clear for the red marks, with a live count for screen readers. */
export function MarkingToolbar({ markCount, onUndo, onClear }: MarkingToolbarProps) {
  const empty = markCount === 0;
  const t = useMessages().marking;
  return (
    <div className="flex w-full items-center justify-between gap-3">
      <p aria-live="polite" className="text-sm text-muted">
        {t.markCount(markCount)}
      </p>
      <div className="flex shrink-0 gap-2">
        <button type="button" className={buttonClass} onClick={onUndo} disabled={empty}>
          {t.undo}
        </button>
        <button type="button" className={buttonClass} onClick={onClear} disabled={empty}>
          {t.clear}
        </button>
      </div>
    </div>
  );
}
