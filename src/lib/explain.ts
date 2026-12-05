import { explainRequestSchema, questionSchema, type ExplainRequest } from "./schemas";
import type { Settings } from "./settings";
import type { z } from "zod";

export type Question = z.infer<typeof questionSchema>;
export type ExplainMode = "symbol" | "full";

export const QUESTION_LABELS: Record<Question, string> = {
  meaning: "What does it mean?",
  reading: "How do I read it?",
  why: "Why is it here?",
};

/** What the main button does: explain the circled symbol, or the whole formula. */
export function explainAction(markCount: number): { mode: ExplainMode; label: string } {
  return markCount > 0
    ? { mode: "symbol", label: "Explain this symbol" }
    : { mode: "full", label: "Explain everything" };
}

interface ExplainInput {
  image: string;
  mode: ExplainMode;
  question: Question;
  note: string;
  settings: Settings;
}

/**
 * The request for POST /api/explain, validated with the same schema the
 * server uses. In full mode the question and note are dropped.
 */
export function buildExplainRequest({ image, mode, question, note, settings }: ExplainInput): ExplainRequest {
  return explainRequestSchema.parse({ ...settings, image, mode, question, note });
}
