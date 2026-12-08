import { describe, expect, it } from "vitest";
import { renderTex } from "../tex";
import { explainResponseSchema, languageSchema, questionSchema, type PhotoRequest } from "../schemas";
import { explainWithMock } from "./mock";

const image = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
const ask = (request: PhotoRequest) => explainWithMock(request, 0);

describe.each(languageSchema.options)("explainWithMock in %s", (language) => {
  it("explains the whole formula in full mode", async () => {
    const answer = await ask({ mode: "full", image, language });
    expect(explainResponseSchema.parse(answer)).toMatchObject({ status: "ok", mode: "full", source: "ai" });
  });

  it.each(questionSchema.options)("explains the circled symbol for the question %s", async (question) => {
    const answer = await ask({ mode: "symbol", image, language, question });
    expect(explainResponseSchema.parse(answer)).toMatchObject({ status: "ok", mode: "symbol", symbol: { latex: "\\mu" } });
  });

  it("answers no_formula or unclear_mark when the note asks for it", async () => {
    const symbol = { mode: "symbol", image, language, question: "meaning" } as const;
    expect(await ask({ ...symbol, note: "No formula, please" })).toMatchObject({ status: "no_formula" });
    expect(await ask({ ...symbol, note: "test unclear" })).toMatchObject({ status: "unclear_mark" });
  });

  it("writes LaTeX that KaTeX renders without errors", async () => {
    const answer = await ask({ mode: "full", image, language });
    if (answer.status !== "ok" || answer.mode !== "full") throw new Error("expected a full answer");
    for (const latex of [answer.formulaLatex, ...answer.symbols.map((symbol) => symbol.latex)]) {
      expect(renderTex(latex)).not.toContain("katex-error");
    }
  });
});

describe("explainWithMock", () => {
  it("answers a note with its own test answer", async () => {
    const plain = await ask({ mode: "symbol", image, language: "en", question: "why" });
    const noted = await ask({ mode: "symbol", image, language: "en", question: "why", note: "is it the mean?" });
    if (plain.status !== "ok" || noted.status !== "ok" || plain.mode !== "symbol" || noted.mode !== "symbol") {
      throw new Error("expected symbol answers");
    }
    expect(noted.symbol.answer).not.toBe(plain.symbol.answer);
    expect(noted.symbol.answer).toMatch(/mock/);
  });
});
