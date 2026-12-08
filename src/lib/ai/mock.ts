import type { ExplainResponse, PhotoRequest } from "../schemas";
import { MOCK_FORMULA, MOCK_TEXT } from "./mock-answers";

/** Long enough to see the loading state, short enough not to slow down testing. */
const MOCK_DELAY_MS = 1500;

// Typed in the note, in any language, to see the answers that explain nothing.
const NO_FORMULA = /no formula/i;
const UNCLEAR = /unclear/i;

function mockAnswer(request: PhotoRequest): ExplainResponse {
  const text = MOCK_TEXT[request.language];
  if (request.mode === "full") {
    return {
      status: "ok",
      mode: "full",
      source: "ai",
      formulaLatex: MOCK_FORMULA,
      context: text.context,
      summary: text.summary,
      symbols: text.symbols,
      otherFormulasDetected: false,
    };
  }
  const note = request.note ?? "";
  if (NO_FORMULA.test(note)) return { status: "no_formula", message: text.noFormula };
  if (UNCLEAR.test(note)) return { status: "unclear_mark", message: text.unclearMark };
  return {
    status: "ok",
    mode: "symbol",
    source: "ai",
    formulaLatex: MOCK_FORMULA,
    context: text.context,
    symbol: {
      latex: "\\mu",
      ...text.mu,
      answer: note ? text.answers.note : text.answers[request.question],
    },
  };
}

/**
 * Stands in for Gemini when AI_MODE=mock: realistic fixed answers after a short
 * pause, without spending quota. The photo is ignored.
 */
export async function explainWithMock(request: PhotoRequest, delayMs = MOCK_DELAY_MS): Promise<ExplainResponse> {
  await new Promise((resolve) => setTimeout(resolve, delayMs));
  return mockAnswer(request);
}
