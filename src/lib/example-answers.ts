import data from "../../data/examples.json";
import { examplesFileSchema } from "./examples";
import type { ExampleId, ExplainResponse, Language } from "./schemas";

type ExampleQuery = { exampleId: ExampleId; mode: "symbol" | "full"; language: Language };

let answers: ReturnType<typeof examplesFileSchema.parse> | null = null;

/**
 * The pre-generated answer for an example (SPEC 5.4): no Gemini call, no quota.
 * The file is validated on first use, so a broken file only breaks examples,
 * never photo requests.
 */
export function exampleAnswer({ exampleId, mode, language }: ExampleQuery): ExplainResponse {
  answers ??= examplesFileSchema.parse(data);
  return answers[exampleId][mode][language];
}
