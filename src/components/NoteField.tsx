"use client";

import { useId, useState } from "react";
import { NOTE_MAX_LENGTH } from "@/lib/schemas";

interface NoteFieldProps {
  value: string;
  onChange: (note: string) => void;
}

// autoFocus does not scroll a field that is inside the viewport but covered by the
// sticky Explain bar, so focus by hand and scroll it clear (see scroll-mb-36).
function focusAndReveal(field: HTMLTextAreaElement | null) {
  if (!field) return;
  field.focus({ preventScroll: true });
  field.scrollIntoView({ block: "nearest" });
}

/** An optional short question about the symbol, folded away by default. */
export function NoteField({ value, onChange }: NoteFieldProps) {
  const [open, setOpen] = useState(false);
  const id = useId();

  if (!open) {
    return (
      <button
        type="button"
        aria-expanded="false"
        onClick={() => setOpen(true)}
        className="focus-ring w-fit cursor-pointer rounded-full px-1 text-sm font-medium text-muted underline underline-offset-4"
      >
        Add a note
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        Your note
      </label>
      <textarea
        id={id}
        ref={focusAndReveal}
        rows={2}
        maxLength={NOTE_MAX_LENGTH}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="For example: is this the same as the mean?"
        aria-describedby={`${id}-count`}
        className="focus-ring scroll-mb-36 resize-none rounded-xl border border-border bg-background px-3 py-2 text-base"
      />
      <p id={`${id}-count`} className="self-end text-xs text-muted">
        {value.length}/{NOTE_MAX_LENGTH}
      </p>
    </div>
  );
}
