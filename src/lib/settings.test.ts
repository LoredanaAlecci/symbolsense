import { describe, expect, it } from "vitest";
import { parseSettings } from "./settings";

describe("parseSettings", () => {
  it("uses English when nothing is stored", () => {
    expect(parseSettings(null)).toEqual({ language: "en" });
  });

  it("reads valid stored settings", () => {
    expect(parseSettings('{"language":"nb"}')).toEqual({ language: "nb" });
  });

  it("replaces an unknown language with English", () => {
    expect(parseSettings('{"language":"fr"}')).toEqual({ language: "en" });
  });

  it("ignores settings from older versions, such as the removed level", () => {
    expect(parseSettings('{"language":"es","level":"intermediate"}')).toEqual({ language: "es" });
  });

  it.each(["not json", "42", "null", '"es"', "[]"])("falls back to defaults for %s", (stored) => {
    expect(parseSettings(stored)).toEqual({ language: "en" });
  });
});
