import { describe, expect, it } from "vitest";
import type { MarkingDraft } from "./app-state";
import { ellipseStroke, EXAMPLES, exampleRequest } from "./examples";
import { MAX_IMAGE_SIDE } from "./image/fit";

describe("ellipseStroke", () => {
  const stroke = ellipseStroke({ x: 100, y: 50 }, 20, 10, 4);

  it("is a closed loop", () => {
    expect(stroke.points.at(0)).toEqual(stroke.points.at(-1));
  });

  it("stays on the oval around the center", () => {
    for (const { x, y } of stroke.points) {
      expect(((x - 100) / 20) ** 2 + ((y - 50) / 10) ** 2).toBeCloseTo(1);
    }
  });

  it("keeps the given width", () => {
    expect(stroke.width).toBe(4);
  });
});

describe("EXAMPLES", () => {
  it.each(Object.entries(EXAMPLES))("%s marks a spot inside the scaled photo", (_id, { mark }) => {
    for (const { x, y } of mark.points) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(Math.max(x, y)).toBeLessThanOrEqual(MAX_IMAGE_SIDE);
    }
  });
});

describe("exampleRequest", () => {
  const { mark } = EXAMPLES["example-1"];
  const untouched: MarkingDraft = { strokes: [mark], question: "meaning", note: "" };
  const asked = (mode: "symbol" | "full") => ({ exampleId: "example-1", mode, language: "nb" });

  it.each(["symbol", "full"] as const)("asks for the pre-generated %s answer while nothing changed", (mode) => {
    expect(exampleRequest("example-1", mode, untouched, "nb")).toEqual(asked(mode));
  });

  it("still uses the pre-generated full answer after the mark is cleared", () => {
    expect(exampleRequest("example-1", "full", { ...untouched, strokes: [] }, "nb")).toEqual(asked("full"));
  });

  it.each<[string, MarkingDraft]>([
    ["another question", { ...untouched, question: "why" }],
    ["a note", { ...untouched, note: "why squared?" }],
    ["an extra mark", { ...untouched, strokes: [mark, ellipseStroke({ x: 10, y: 10 }, 5, 5)] }],
    ["a redrawn mark", { ...untouched, strokes: [ellipseStroke({ x: 990, y: 178 }, 68, 104)] }],
  ])("sends the photo instead after %s in symbol mode", (_change, draft) => {
    expect(exampleRequest("example-1", "symbol", draft, "en")).toBeNull();
  });

  it("sends the photo instead when the whole formula has a new mark", () => {
    const draft = { ...untouched, strokes: [ellipseStroke({ x: 10, y: 10 }, 5, 5)] };
    expect(exampleRequest("example-1", "full", draft, "en")).toBeNull();
  });

  it("ignores the question and note in full mode", () => {
    expect(exampleRequest("example-1", "full", { ...untouched, question: "why", note: "x" }, "nb")).toEqual(asked("full"));
  });
});
