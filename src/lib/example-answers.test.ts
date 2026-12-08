import { describe, expect, it } from "vitest";
import data from "../../data/examples.json";
import { exampleAnswer } from "./example-answers";
import { examplesFileSchema } from "./examples";
import { exampleIdSchema, languageSchema, modeSchema } from "./schemas";

const combinations = exampleIdSchema.options.flatMap((exampleId) =>
  modeSchema.options.flatMap((mode) => languageSchema.options.map((language) => ({ exampleId, mode, language }))),
);

describe("data/examples.json", () => {
  it("has a valid answer for every example, mode and language", () => {
    const result = examplesFileSchema.safeParse(data);
    expect(result.error?.issues.map((issue) => issue.path.join("."))).toBeUndefined();
  });

  it.each(combinations)("$exampleId / $mode / $language is an explained example", (query) => {
    const answer = exampleAnswer(query);
    expect(answer).toMatchObject({ status: "ok", mode: query.mode, source: "example" });
  });
});
