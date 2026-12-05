import { explainAction, type ExplainMode } from "@/lib/explain";

interface ExplainActionsProps {
  markCount: number;
  onExplain: (mode: ExplainMode) => void;
}

/** The main action, kept at the bottom of the screen within reach of the thumb. */
export function ExplainActions({ markCount, onExplain }: ExplainActionsProps) {
  const { mode, label } = explainAction(markCount);
  return (
    <div className="sticky bottom-0 -mx-4 mt-auto flex flex-col items-center gap-2 bg-background px-4 pt-3 pb-[max(env(safe-area-inset-bottom),1rem)]">
      <button type="button" className="button-primary" onClick={() => onExplain(mode)}>
        {label}
      </button>
      {markCount > 0 && (
        <button
          type="button"
          onClick={() => onExplain("full")}
          className="focus-ring cursor-pointer rounded-full px-3 py-1 text-sm font-medium text-muted underline underline-offset-4"
        >
          Explain the whole formula instead
        </button>
      )}
    </div>
  );
}
