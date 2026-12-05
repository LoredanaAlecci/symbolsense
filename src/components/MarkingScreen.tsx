"use client";

import { useState } from "react";
import { buildExplainRequest, type ExplainMode, type Question } from "@/lib/explain";
import { toJpegDataUrl } from "@/lib/image/encode";
import { markPhoto } from "@/lib/image/mark-photo";
import type { MarkingDraft } from "@/lib/app-state";
import type { ExplainRequest } from "@/lib/schemas";
import { ExplainActions } from "./ExplainActions";
import { MarkingCanvas } from "./MarkingCanvas";
import { MarkingToolbar } from "./MarkingToolbar";
import { NoteField } from "./NoteField";
import { photoErrorMessage } from "./photo-error-message";
import { QuickQuestions } from "./QuickQuestions";
import { useMarking } from "./use-marking";
import { useSettings } from "./use-settings";

interface MarkingScreenProps {
  photo: HTMLCanvasElement;
  /** Marks, question and note to start from, when coming back to adjust them. */
  draft: MarkingDraft | null;
  onRetake: () => void;
  onExplain: (request: ExplainRequest, draft: MarkingDraft) => void;
}

const EMPTY_DRAFT: MarkingDraft = { strokes: [], question: "meaning", note: "" };

/** Circle a symbol on the photo, choose what to ask, and send it. */
export function MarkingScreen({ photo, draft, onRetake, onExplain }: MarkingScreenProps) {
  const initial = draft ?? EMPTY_DRAFT;
  const { markCount, getStrokes, undo, clear, ...canvas } = useMarking(photo, initial.strokes);
  const { settings } = useSettings();
  const [question, setQuestion] = useState<Question>(initial.question);
  const [note, setNote] = useState(initial.note);
  const [error, setError] = useState<string | null>(null);

  function handleExplain(mode: ExplainMode) {
    try {
      // The marks are drawn onto the image in both modes: in full mode they point at the formula.
      const strokes = getStrokes();
      const image = toJpegDataUrl(markPhoto(photo, strokes));
      onExplain(buildExplainRequest({ image, mode, question, note, settings }), { strokes, question, note });
    } catch (failure) {
      setError(photoErrorMessage(failure));
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-3 px-4 pt-[max(env(safe-area-inset-top),1rem)]">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Circle a symbol</h1>
        <button type="button" onClick={onRetake} className="focus-ring rounded-full px-4 py-2 font-medium text-muted">
          Retake
        </button>
      </div>

      <MarkingCanvas {...canvas} />
      <MarkingToolbar markCount={markCount} onUndo={undo} onClear={clear} />

      {markCount > 0 && (
        <>
          <QuickQuestions value={question} onChange={setQuestion} />
          <NoteField value={note} onChange={setNote} />
        </>
      )}

      {error && (
        <p role="alert" className="text-center text-sm text-danger">
          {error}
        </p>
      )}
      <ExplainActions markCount={markCount} onExplain={handleExplain} />
    </main>
  );
}
