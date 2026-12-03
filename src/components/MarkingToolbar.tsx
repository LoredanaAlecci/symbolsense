interface MarkingToolbarProps {
  markCount: number;
  onUndo: () => void;
  onClear: () => void;
}

const buttonClass =
  "h-12 flex-1 rounded-full border border-zinc-300 px-5 font-medium text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-100 dark:focus-visible:outline-zinc-100";

export function markCountLabel(count: number): string {
  if (count === 0) return "Circle the symbol you don't understand.";
  return count === 1 ? "1 mark" : `${count} marks`;
}

/** Undo and Clear for the red marks, with a live count for screen readers. */
export function MarkingToolbar({ markCount, onUndo, onClear }: MarkingToolbarProps) {
  const empty = markCount === 0;
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <p aria-live="polite" className="text-sm text-zinc-600 dark:text-zinc-400">
        {markCountLabel(markCount)}
      </p>
      <div className="flex w-full gap-3">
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
