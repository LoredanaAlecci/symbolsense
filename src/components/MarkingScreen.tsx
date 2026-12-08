"use client";

import { useState } from "react";
import { buildExplainRequest, type ExplainMode, type Question } from "@/lib/explain";
import { toJpegDataUrl } from "@/lib/image/encode";
import { markPhoto } from "@/lib/image/mark-photo";
import { photoFailure, type PhotoFailure } from "@/lib/image/photo-error";
import type { MarkingDraft } from "@/lib/app-state";
import { exampleRequest } from "@/lib/examples";
import type { ExampleId, ExplainRequest } from "@/lib/schemas";
import { ExplainActions } from "./ExplainActions";
import { MarkingCanvas } from "./MarkingCanvas";
import { MarkingToolbar } from "./MarkingToolbar";
import { NoteField } from "./NoteField";
import { QuickQuestions } from "./QuickQuestions";
import { useMarking } from "./use-marking";
import { useSettings } from "./use-settings";
import { useMessages } from "./use-messages";

interface MarkingScreenProps {
  photo: HTMLCanvasElement;
  /** The example this photo is, if any: its answers are pre-generated. */
  example: ExampleId | null;
  /** Marks, question and note to start from: an example's own mark, or what the user had before. */
  draft: MarkingDraft | null;
  onRetake: () => void;
  /** `preview` is the marked image, shown as a thumbnail while and after explaining. */
  onExplain: (request: ExplainRequest, draft: MarkingDraft, preview: string) => void;
}

const EMPTY_DRAFT: MarkingDraft = { strokes: [], question: "meaning", note: "" };

/** Circle a symbol on the photo, choose what to ask, and send it. */
export function MarkingScreen({ photo, example, draft, onRetake, onExplain }: MarkingScreenProps) {
  const initial = draft ?? EMPTY_DRAFT;
  const { markCount, getStrokes, undo, clear, ...canvas } = useMarking(photo, initial.strokes);
  const { settings } = useSettings();
  const messages = useMessages();
  const [question, setQuestion] = useState<Question>(initial.question);
  const [note, setNote] = useState(initial.note);
  const [error, setError] = useState<PhotoFailure | null>(null);

  function handleExplain(mode: ExplainMode) {
    try {
      // The marks are drawn onto the image in both modes: in full mode they point at the formula.
      const current: MarkingDraft = { strokes: getStrokes(), question, note };
      const image = toJpegDataUrl(markPhoto(photo, current.strokes));
      // An untouched example is answered from data/examples.json, without spending quota.
      const request =
        (example && exampleRequest(example, mode, current, settings.language)) ??
        buildExplainRequest({ image, mode, question, note, settings });
      onExplain(request, current, image);
    } catch (failure) {
      setError(photoFailure(failure));
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-3 px-4 pt-[max(env(safe-area-inset-top),1rem)]">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">{messages.marking.title}</h1>
        <button type="button" onClick={onRetake} className="focus-ring rounded-full px-4 py-2 font-medium text-muted">
          {messages.marking.retake}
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
          {messages.photoErrors[error]}
        </p>
      )}
      <ExplainActions markCount={markCount} onExplain={handleExplain} />
    </main>
  );
}
