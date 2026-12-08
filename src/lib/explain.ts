import type { Messages } from "./messages";
import { explainRequestSchema, questionSchema, type ExplainRequest } from "./schemas";
import type { Settings } from "./settings";
import type { z } from "zod";

export type Question = z.infer<typeof questionSchema>;
export type ExplainMode = "symbol" | "full";

/** What the main button does: explain the circled symbol, or the whole formula. */
export function explainMode(markCount: number): ExplainMode {
  return markCount > 0 ? "symbol" : "full";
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

/** "Explain the whole formula": the same photo and language in full mode. */
export function wholeFormulaRequest(request: ExplainRequest): ExplainRequest {
  return explainRequestSchema.parse({ ...request, mode: "full" });
}

/** The heading for the AI's answer to what the user asked: their note, or the quick question. */
export function answerLabel(request: ExplainRequest, messages: Pick<Messages, "questions" | "quote">): string {
  if (!("question" in request)) return messages.questions.meaning;
  return request.note ? messages.quote(request.note) : messages.questions[request.question];
}
