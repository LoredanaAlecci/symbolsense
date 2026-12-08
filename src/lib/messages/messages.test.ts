import { describe, expect, it } from "vitest";
import { languageSchema } from "../schemas";
import { MESSAGES } from ".";

// Every text of a language, with functions called on a sample value.
function texts(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string") return [[path, value]];
  if (typeof value === "function") return [[path, String(value(2))]];
  return Object.entries(value as object).flatMap(([key, child]) => texts(child, path ? `${path}.${key}` : key));
}

describe.each(languageSchema.options)("messages in %s", (language) => {
  const messages = MESSAGES[language];

  it("has no empty text", () => {
    for (const [path, text] of texts(messages)) expect(text.trim(), path).not.toBe("");
  });

  it("counts marks and invites the user to circle when there are none", () => {
    expect(messages.marking.markCount(1)).toMatch(/^1 /);
    expect(messages.marking.markCount(3)).toMatch(/^3 /);
    expect(messages.marking.markCount(0)).not.toMatch(/\d/);
  });

  it("quotes the user's note as it is", () => {
    expect(messages.quote("is this the mean?")).toContain("is this the mean?");
  });
});

describe("translations", () => {
  it("translate almost every text from English", () => {
    const english = new Map(texts(MESSAGES.en));
    for (const language of ["nb", "es"] as const) {
      // "Zoom" is the same word in all three languages.
      const untranslated = texts(MESSAGES[language]).filter(([path, text]) => english.get(path) === text);
      expect(untranslated.map(([path]) => path), language).toEqual(["marking.zoom"]);
    }
  });
});
