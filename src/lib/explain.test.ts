import { describe, expect, it } from "vitest";
import { answerLabel, buildExplainRequest, explainMode, wholeFormulaRequest } from "./explain";
import { MESSAGES } from "./messages";

const image = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
const settings = { language: "es" } as const;

describe("explainMode", () => {
  it("explains the circled symbol when there is a mark", () => {
    expect(explainMode(1)).toBe("symbol");
    expect(explainMode(3)).toBe("symbol");
  });

  it("explains everything when nothing is circled", () => {
    expect(explainMode(0)).toBe("full");
  });
});

describe("buildExplainRequest", () => {
  it("builds a symbol request with the question, note and settings", () => {
    const request = buildExplainRequest({ image, mode: "symbol", question: "why", note: " is it the mean? ", settings });
    expect(request).toEqual({
      image,
      mode: "symbol",
      question: "why",
      note: "is it the mean?",
      language: "es",
    });
  });

  it("leaves out an empty note", () => {
    const request = buildExplainRequest({ image, mode: "symbol", question: "meaning", note: "   ", settings });
    expect(request).not.toHaveProperty("note", expect.any(String));
  });

  it("drops the question and note in full mode", () => {
    const request = buildExplainRequest({ image, mode: "full", question: "why", note: "hello", settings });
    expect(request).toEqual({ image, mode: "full", language: "es" });
  });

  it("refuses to build a request the API would reject", () => {
    expect(() =>
      buildExplainRequest({ image: "not an image", mode: "full", question: "meaning", note: "", settings }),
    ).toThrow();
  });
});

describe("wholeFormulaRequest", () => {
  it("keeps the photo and language and drops the question and note", () => {
    const image = "data:image/jpeg;base64,AAAA";
    const symbol = { mode: "symbol", image, language: "nb", question: "why", note: "mean?" } as const;
    expect(wholeFormulaRequest(symbol)).toEqual({ mode: "full", image, language: "nb" });
  });

  it("keeps an example as an example", () => {
    const example = { exampleId: "example-2", mode: "symbol", language: "es" } as const;
    expect(wholeFormulaRequest(example)).toEqual({ ...example, mode: "full" });
  });
});

describe("answerLabel", () => {
  const symbol = { mode: "symbol", image: "data:image/jpeg;base64,AAAA", language: "en", question: "reading" } as const;

  it("quotes the note when there is one", () => {
    expect(answerLabel({ ...symbol, note: "is this the mean?" }, MESSAGES.en)).toBe("“is this the mean?”");
    expect(answerLabel({ ...symbol, note: "er dette snittet?" }, MESSAGES.nb)).toBe("«er dette snittet?»");
  });

  it("uses the quick question otherwise, in the interface's language", () => {
    expect(answerLabel(symbol, MESSAGES.en)).toBe("How do I read it?");
    expect(answerLabel(symbol, MESSAGES.es)).toBe("¿Cómo se lee?");
  });
});
