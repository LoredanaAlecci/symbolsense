import { describe, expect, it } from "vitest";
import {
  decodedByteLength,
  explainRequestSchema,
  explainResponseSchema,
  MAX_IMAGE_BYTES,
} from "./schemas";

const JPEG = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
const PNG = "data:image/png;base64,iVBORw0KGgo=";

const prefs = { language: "en", level: "beginner" } as const;

describe("explainRequestSchema", () => {
  it("accepts a symbol request and defaults the question", () => {
    const result = explainRequestSchema.parse({ ...prefs, mode: "symbol", image: JPEG });
    expect(result).toEqual({ ...prefs, mode: "symbol", image: JPEG, question: "meaning" });
  });

  it("accepts a PNG image and an explicit question", () => {
    const result = explainRequestSchema.parse({
      language: "nb",
      level: "intermediate",
      mode: "symbol",
      image: PNG,
      question: "why",
    });
    expect(result).toMatchObject({ question: "why", image: PNG });
  });

  it("trims the note and drops it when empty", () => {
    const trimmed = explainRequestSchema.parse({
      ...prefs,
      mode: "symbol",
      image: JPEG,
      note: "  is this the mean?  ",
    });
    expect(trimmed).toMatchObject({ note: "is this the mean?" });

    const empty = explainRequestSchema.parse({ ...prefs, mode: "symbol", image: JPEG, note: "   " });
    expect(empty).not.toHaveProperty("note", expect.any(String));
  });

  it("accepts a 150-character note and rejects a 151-character one", () => {
    const request = { ...prefs, mode: "symbol", image: JPEG };
    expect(explainRequestSchema.safeParse({ ...request, note: "a".repeat(150) }).success).toBe(true);
    expect(explainRequestSchema.safeParse({ ...request, note: "a".repeat(151) }).success).toBe(false);
  });

  it("strips question and note from a full request", () => {
    const result = explainRequestSchema.parse({
      ...prefs,
      mode: "full",
      image: JPEG,
      question: "why",
      note: "hello",
    });
    expect(result).toEqual({ ...prefs, mode: "full", image: JPEG });
  });

  it("accepts an example request without an image", () => {
    const result = explainRequestSchema.parse({ ...prefs, mode: "full", exampleId: "example-2" });
    expect(result).toEqual({ ...prefs, mode: "full", exampleId: "example-2" });
  });
});

describe("explainRequestSchema rejections", () => {
  it.each([
    ["an unknown example", { ...prefs, mode: "symbol", exampleId: "example-9" }],
    ["an unknown language", { ...prefs, language: "fr", mode: "full", image: JPEG }],
    ["an unknown level", { ...prefs, level: "expert", mode: "full", image: JPEG }],
    ["an unknown mode", { ...prefs, mode: "solve", image: JPEG }],
    ["an unknown question", { ...prefs, mode: "symbol", image: JPEG, question: "solve" }],
    ["a missing image", { ...prefs, mode: "symbol" }],
    ["a GIF image", { ...prefs, mode: "full", image: "data:image/gif;base64,R0lGODlh" }],
    ["a plain URL", { ...prefs, mode: "full", image: "https://example.com/a.jpg" }],
    ["corrupt base64", { ...prefs, mode: "full", image: "data:image/jpeg;base64,abc$" }],
    ["badly padded base64", { ...prefs, mode: "full", image: "data:image/jpeg;base64,abcde" }],
    ["an empty payload", { ...prefs, mode: "full", image: "data:image/jpeg;base64," }],
  ])("rejects %s", (_label, input) => {
    expect(explainRequestSchema.safeParse(input).success).toBe(false);
  });
});

describe("decodedByteLength", () => {
  it.each([
    ["no padding", "data:image/png;base64,AAAA", 3],
    ["one padding character", "data:image/png;base64,AAA=", 2],
    ["two padding characters", "data:image/png;base64,AA==", 1],
  ])("measures base64 with %s", (_label, dataUrl, bytes) => {
    expect(decodedByteLength(dataUrl)).toBe(bytes);
  });

  it("matches Buffer decoding", () => {
    const payload = Buffer.from("SymbolSense!?").toString("base64");
    expect(decodedByteLength(`data:image/png;base64,${payload}`)).toBe(13);
  });

  it.each([MAX_IMAGE_BYTES, MAX_IMAGE_BYTES + 1])("measures a %i-byte payload exactly", (size) => {
    const base64 = Buffer.alloc(size).toString("base64");
    expect(decodedByteLength(`data:image/jpeg;base64,${base64}`)).toBe(size);
  });
});

describe("explainResponseSchema", () => {
  const symbol = {
    latex: "\\bar{x}",
    name: "x bar",
    howToRead: '"x bar"',
    meaning: "The sample mean.",
  };
  const ok = { status: "ok", formulaLatex: "s^2", context: "Statistics", source: "ai" } as const;

  it("accepts a symbol result with optional answer and pitfall", () => {
    const result = {
      ...ok,
      mode: "symbol",
      symbol: { ...symbol, answer: "Yes.", pitfall: "Don't confuse it with μ." },
    };
    expect(explainResponseSchema.parse(result)).toEqual(result);
    expect(explainResponseSchema.safeParse({ ...ok, mode: "symbol", symbol }).success).toBe(true);
  });

  it("accepts a full result", () => {
    const result = {
      ...ok,
      source: "cache",
      mode: "full",
      summary: "Sample variance.",
      symbols: [symbol],
      otherFormulasDetected: false,
    };
    expect(explainResponseSchema.parse(result)).toEqual(result);
  });

  it.each(["no_formula", "unclear_mark"])("accepts a %s result", (status) => {
    expect(explainResponseSchema.safeParse({ status, message: "Try again." }).success).toBe(true);
  });

  it.each([
    ["an unknown status", { status: "maybe", message: "?" }],
    ["a missing message", { status: "no_formula" }],
    ["a missing symbol", { ...ok, mode: "symbol" }],
    ["a symbol without a meaning", { ...ok, mode: "symbol", symbol: { ...symbol, meaning: "" } }],
    ["an unknown source", { ...ok, source: "guess", mode: "symbol", symbol }],
    [
      "a full result with no symbols",
      { ...ok, mode: "full", summary: "S", symbols: [], otherFormulasDetected: false },
    ],
    ["a full result without otherFormulasDetected", { ...ok, mode: "full", summary: "S", symbols: [symbol] }],
  ])("rejects %s", (_label, input) => {
    expect(explainResponseSchema.safeParse(input).success).toBe(false);
  });
});
