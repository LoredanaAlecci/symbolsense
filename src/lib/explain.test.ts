import { describe, expect, it } from "vitest";
import { buildExplainRequest, explainAction } from "./explain";

const image = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
const settings = { language: "es" } as const;

describe("explainAction", () => {
  it("explains the circled symbol when there is a mark", () => {
    expect(explainAction(1)).toEqual({ mode: "symbol", label: "Explain this symbol" });
    expect(explainAction(3).mode).toBe("symbol");
  });

  it("explains everything when nothing is circled", () => {
    expect(explainAction(0)).toEqual({ mode: "full", label: "Explain everything" });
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
