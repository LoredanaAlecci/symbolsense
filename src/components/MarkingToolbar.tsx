interface MarkingToolbarProps {
  markCount: number;
  onUndo: () => void;
  onClear: () => void;
}

export function markCountLabel(count: number): string {
  if (count === 0) return "Circle the symbol you don't understand.";
  return count === 1 ? "1 mark" : `${count} marks`;
}

/** Undo and Clear for the red marks, with a live count for screen readers. */
export function MarkingToolbar({ markCount, onUndo, onClear }: MarkingToolbarProps) {
  const empty = markCount === 0;
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <p aria-live="polite" className="text-sm text-muted">
        {markCountLabel(markCount)}
      </p>
      <div className="flex w-full gap-3">
        <button type="button" className="button-secondary" onClick={onUndo} disabled={empty}>
          Undo
        </button>
        <button type="button" className="button-secondary" onClick={onClear} disabled={empty}>
          Clear
        </button>
      </div>
    </div>
  );
}
