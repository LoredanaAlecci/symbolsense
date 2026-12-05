interface MarkingToolbarProps {
  markCount: number;
  onUndo: () => void;
  onClear: () => void;
}

const buttonClass =
  "focus-ring h-11 cursor-pointer rounded-full border border-border px-4 text-sm font-medium disabled:cursor-default disabled:opacity-40";

export function markCountLabel(count: number): string {
  if (count === 0) return "Circle the symbol you don't understand.";
  return count === 1 ? "1 mark" : `${count} marks`;
}

/** Undo and Clear for the red marks, with a live count for screen readers. */
export function MarkingToolbar({ markCount, onUndo, onClear }: MarkingToolbarProps) {
  const empty = markCount === 0;
  return (
    <div className="flex w-full items-center justify-between gap-3">
      <p aria-live="polite" className="text-sm text-muted">
        {markCountLabel(markCount)}
      </p>
      <div className="flex shrink-0 gap-2">
        <button type="button" className={buttonClass} onClick={onUndo} disabled={empty}>
          Undo
        </button>
        <button type="button" className={buttonClass} onClick={onClear} disabled={empty}>
          Clear
        </button>
      </div>
    </div>
  );
}
