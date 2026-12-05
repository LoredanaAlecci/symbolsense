"use client";

import { useState } from "react";
import { buildExplainRequest, type ExplainMode, type Question } from "@/lib/explain";
import { toJpegDataUrl } from "@/lib/image/encode";
import { markPhoto } from "@/lib/image/mark-photo";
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
  onRetake: () => void;
  onExplain: (request: ExplainRequest) => void;
}

/** Circle a symbol on the photo, choose what to ask, and send it. */
export function MarkingScreen({ photo, onRetake, onExplain }: MarkingScreenProps) {
  const { markCount, getStrokes, undo, clear, ...canvas } = useMarking(photo);
  const { settings } = useSettings();
  const [question, setQuestion] = useState<Question>("meaning");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleExplain(mode: ExplainMode) {
    try {
      // The marks are drawn onto the image in both modes: in full mode they point at the formula.
      const image = toJpegDataUrl(markPhoto(photo, getStrokes()));
      onExplain(buildExplainRequest({ image, mode, question, note, settings }));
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
