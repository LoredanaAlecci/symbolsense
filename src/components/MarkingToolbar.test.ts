import { describe, expect, it } from "vitest";
import { markCountLabel } from "./MarkingToolbar";

describe("markCountLabel", () => {
  it("invites the user to circle a symbol when there are no marks", () => {
    expect(markCountLabel(0)).toBe("Circle the symbol you don't understand.");
  });

  it("counts marks", () => {
    expect(markCountLabel(1)).toBe("1 mark");
    expect(markCountLabel(3)).toBe("3 marks");
  });
});
