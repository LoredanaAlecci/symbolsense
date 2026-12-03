import { describe, expect, it, vi } from "vitest";
import {
  extendStroke,
  finishStroke,
  MARK_COLOR,
  paintStrokes,
  startStroke,
  strokeWidthAt,
  toImagePoint,
} from "./strokes";

const image = { width: 1600, height: 400 };

describe("toImagePoint", () => {
  it("undoes the viewport's zoom and pan", () => {
    expect(toImagePoint({ scale: 2, x: -100, y: 50 }, { x: 300, y: 250 })).toEqual({ x: 200, y: 100 });
  });
});

describe("strokeWidthAt", () => {
  it("keeps marks about 5 screen pixels wide at medium zoom", () => {
    expect(strokeWidthAt(0.5, image)).toBe(10);
  });

  it("never gets thinner than 0.3% of the longest side, so the AI can see it", () => {
    expect(strokeWidthAt(10, image)).toBeCloseTo(4.8);
  });

  it("never gets thicker than 0.8% of the longest side, so it does not hide the symbol", () => {
    expect(strokeWidthAt(0.1, image)).toBeCloseTo(12.8);
  });
});

describe("drawing a mark", () => {
  const viewport = { scale: 0.5, x: 10, y: 20 };

  it("stores points in image coordinates with the width for the current zoom", () => {
    const draft = extendStroke(startStroke({ x: 10, y: 20 }, viewport, image), [{ x: 60, y: 20 }], viewport);
    expect(draft.stroke).toEqual({
      points: [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
      ],
      width: 10,
    });
  });

  it("adds every coalesced point and measures the length on screen", () => {
    const draft = extendStroke(
      startStroke({ x: 0, y: 0 }, viewport, image),
      [
        { x: 3, y: 4 },
        { x: 6, y: 8 },
      ],
      viewport,
    );
    expect(draft.stroke.points).toHaveLength(3);
    expect(draft.screenLength).toBe(10);
  });

  it("keeps a mark that is long enough", () => {
    const draft = extendStroke(startStroke({ x: 0, y: 0 }, viewport, image), [{ x: 10, y: 0 }], viewport);
    expect(finishStroke(draft)).toBe(draft.stroke);
  });

  it("discards an accidental tap", () => {
    const draft = extendStroke(startStroke({ x: 0, y: 0 }, viewport, image), [{ x: 4, y: 3 }], viewport);
    expect(finishStroke(draft)).toBeNull();
    expect(finishStroke(startStroke({ x: 0, y: 0 }, viewport, image))).toBeNull();
  });
});

describe("paintStrokes", () => {
  it("draws each mark as a round red line of its own width", () => {
    const context = {
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      strokeStyle: "" as CanvasRenderingContext2D["strokeStyle"],
      lineWidth: 1,
      lineCap: "butt" as CanvasLineCap,
      lineJoin: "miter" as CanvasLineJoin,
    };
    paintStrokes(context, [
      { points: [{ x: 0, y: 0 }, { x: 5, y: 5 }, { x: 9, y: 0 }], width: 8 },
      { points: [{ x: 1, y: 1 }, { x: 2, y: 2 }], width: 6 },
    ]);
    expect(context.strokeStyle).toBe(MARK_COLOR);
    expect(context.lineCap).toBe("round");
    expect(context.lineJoin).toBe("round");
    expect(context.moveTo).toHaveBeenNthCalledWith(1, 0, 0);
    expect(context.lineTo).toHaveBeenCalledTimes(3);
    expect(context.stroke).toHaveBeenCalledTimes(2);
    expect(context.lineWidth).toBe(6);
  });
});
