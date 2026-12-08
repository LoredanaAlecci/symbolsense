/**
 * The three example photos (SPEC 5.4). Their answers are generated once with
 * `npm run generate:examples` and served from data/examples.json, so trying an
 * example never spends Gemini quota.
 */
import { z } from "zod";
import type { MarkingDraft } from "./app-state";
import type { ExplainMode } from "./explain";
import {
  type ExampleId,
  type ExplainRequest,
  type Language,
  exampleIdSchema,
  explainResponseSchema,
  languageSchema,
  modeSchema,
} from "./schemas";
import type { Stroke } from "./strokes";
import type { Point } from "./viewport";

interface Example {
  /** What the formula is, for the thumbnail's text alternative. */
  title: string;
  /** Path under public/. */
  src: string;
  /** The fixed red mark, in pixels of the photo scaled to MAX_IMAGE_SIDE. */
  mark: Stroke;
}

const MARK_WIDTH = 10;

/** A closed oval around `center`, the way a student would circle a symbol. */
export function ellipseStroke(center: Point, radiusX: number, radiusY: number, width = MARK_WIDTH): Stroke {
  const steps = 48;
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = (i / steps) * 2 * Math.PI;
    return { x: center.x + radiusX * Math.cos(angle), y: center.y + radiusY * Math.sin(angle) };
  });
  return { points, width };
}

export const EXAMPLES: Record<ExampleId, Example> = {
  // σ² = 1/N Σ (xᵢ − μ)²: the population mean μ.
  "example-1": { title: "Population variance", src: "/examples/example-1.jpg", mark: ellipseStroke({ x: 990, y: 178 }, 68, 104) },
  // U_g(r) = −G·Mm/r: the gravitational constant G.
  "example-2": { title: "Gravitational potential energy", src: "/examples/example-2.jpg", mark: ellipseStroke({ x: 1037, y: 212 }, 66, 90) },
  // n = z²_{α/2} · p(1−p) / E²: the critical value z_{α/2}.
  "example-3": { title: "Sample size for a proportion", src: "/examples/example-3.jpg", mark: ellipseStroke({ x: 527, y: 200 }, 184, 82) },
};

/** How an example opens: its own mark drawn, the default question, no note. */
export function exampleDraft(exampleId: ExampleId): MarkingDraft {
  return { strokes: [EXAMPLES[exampleId].mark], question: "meaning", note: "" };
}

/**
 * The pre-generated example to ask for, if the user has not changed what it
 * was generated from (SPEC 5.4): its own mark, the default question and no
 * note. Otherwise null, and the photo is sent as a normal request.
 */
export function exampleRequest(
  exampleId: ExampleId,
  mode: ExplainMode,
  draft: MarkingDraft,
  language: Language,
): ExplainRequest | null {
  const [first, ...others] = draft.strokes;
  const onlyItsMark = first === EXAMPLES[exampleId].mark && others.length === 0;
  const answered =
    mode === "symbol"
      ? onlyItsMark && draft.question === "meaning" && draft.note.trim() === ""
      : // Full answers were generated from the clean photo: its own mark or none.
        onlyItsMark || draft.strokes.length === 0;
  return answered ? { exampleId, mode, language } : null;
}

/** data/examples.json: one answer per example, mode and language. */
export const examplesFileSchema = z.record(
  exampleIdSchema,
  z.record(modeSchema, z.record(languageSchema, explainResponseSchema)),
);

/** The same file while it is being generated: answers may still be missing. */
export const partialExamplesFileSchema = z.partialRecord(
  exampleIdSchema,
  z.partialRecord(modeSchema, z.partialRecord(languageSchema, explainResponseSchema)),
);
