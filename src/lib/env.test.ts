import { describe, expect, it } from "vitest";
import { getAiMode, getGeminiConfig } from "./env";

describe("getGeminiConfig", () => {
  it("reads the key and the model", () => {
    expect(getGeminiConfig({ GEMINI_API_KEY: "test-key", GEMINI_MODEL: "test-model" })).toEqual({
      apiKey: "test-key",
      model: "test-model",
    });
  });

  it.each([
    ["the key is missing", { GEMINI_MODEL: "test-model" }],
    ["the model is empty", { GEMINI_API_KEY: "test-key", GEMINI_MODEL: "" }],
  ])("throws when %s", (_label, env) => {
    expect(() => getGeminiConfig(env)).toThrow(/GEMINI_API_KEY and GEMINI_MODEL/);
  });

  it("never puts the key in the error message", () => {
    expect(() => getGeminiConfig({ GEMINI_API_KEY: "secret-value" })).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining("secret-value") }),
    );
  });
});

describe("getAiMode", () => {
  it("uses Gemini by default", () => {
    expect(getAiMode({})).toBe("gemini");
  });

  it("uses the mock answers only when AI_MODE is mock", () => {
    expect(getAiMode({ AI_MODE: "mock" })).toBe("mock");
    expect(getAiMode({ AI_MODE: " Mock " })).toBe("mock");
    expect(getAiMode({ AI_MODE: "gemini" })).toBe("gemini");
    expect(getAiMode({ AI_MODE: "mocked" })).toBe("gemini");
  });
});
