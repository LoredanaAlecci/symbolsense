import { describe, expect, it } from "vitest";
import { parseSettings } from "./settings";

describe("parseSettings", () => {
  it("uses English and Beginner when nothing is stored", () => {
    expect(parseSettings(null)).toEqual({ language: "en", level: "beginner" });
  });

  it("reads valid stored settings", () => {
    expect(parseSettings('{"language":"nb","level":"intermediate"}')).toEqual({
      language: "nb",
      level: "intermediate",
    });
  });

  it("replaces only the invalid field", () => {
    expect(parseSettings('{"language":"fr","level":"intermediate"}')).toEqual({
      language: "en",
      level: "intermediate",
    });
  });

  it.each(["not json", "42", "null", '"es"', "[]"])("falls back to defaults for %s", (stored) => {
    expect(parseSettings(stored)).toEqual({ language: "en", level: "beginner" });
  });
});
