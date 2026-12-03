import { describe, expect, it, vi } from "vitest";
import { runGestureEffect, type GestureTargets } from "./run-gesture-effect";

function targets() {
  return {
    update: vi.fn(),
    strokes: { start: vi.fn(), extend: vi.fn(), end: vi.fn(), cancel: vi.fn() },
  } satisfies GestureTargets;
}

describe("runGestureEffect", () => {
  it("sends zoom and pan to the viewport", () => {
    const t = targets();
    runGestureEffect({ type: "pan", dx: 10, dy: 0 }, t, []);
    expect(t.update).toHaveBeenCalledOnce();
    const change = t.update.mock.calls[0][0];
    const frame = { image: { width: 100, height: 100 }, view: { width: 50, height: 50 } };
    expect(change({ scale: 1, x: -20, y: 0 }, frame)).toEqual({ scale: 1, x: -10, y: 0 });
  });

  it("starts a mark at the pointer", () => {
    const t = targets();
    runGestureEffect({ type: "stroke-start", point: { x: 1, y: 2 } }, t, []);
    expect(t.strokes.start).toHaveBeenCalledWith({ x: 1, y: 2 });
  });

  it("extends a mark with every point the pointer went through", () => {
    const t = targets();
    const points = [
      { x: 1, y: 1 },
      { x: 2, y: 2 },
    ];
    runGestureEffect({ type: "stroke-point", point: { x: 2, y: 2 } }, t, points);
    expect(t.strokes.extend).toHaveBeenCalledWith(points);
  });

  it("ends and cancels marks", () => {
    const t = targets();
    runGestureEffect({ type: "stroke-end" }, t, []);
    runGestureEffect({ type: "stroke-cancel" }, t, []);
    expect(t.strokes.end).toHaveBeenCalledOnce();
    expect(t.strokes.cancel).toHaveBeenCalledOnce();
    expect(t.update).not.toHaveBeenCalled();
  });
});
