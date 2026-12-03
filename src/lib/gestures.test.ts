import { describe, expect, it } from "vitest";
import {
  applyGesture,
  idleGesture,
  isTracked,
  pointerDown,
  pointerMove,
  pointerUp,
  type GestureState,
  type PointerInput,
} from "./gestures";
import type { Frame } from "./viewport";

function touch(id: number, x: number, y: number): PointerInput {
  return { id, pointerType: "touch", button: 0, point: { x, y }, spaceHeld: false };
}

function mouse(button: number, x: number, y: number, spaceHeld = false): PointerInput {
  return { id: 1, pointerType: "mouse", button, point: { x, y }, spaceHeld };
}

function twoFingers(): GestureState {
  return pointerDown(pointerDown(idleGesture, touch(1, 100, 100)), touch(2, 200, 100));
}

describe("touch gestures", () => {
  it("does nothing with a single finger, which is reserved for drawing", () => {
    const state = pointerDown(idleGesture, touch(1, 100, 100));
    expect(pointerMove(state, touch(1, 150, 120)).effect).toBeNull();
  });

  it("pinches with two fingers", () => {
    const { effect } = pointerMove(twoFingers(), touch(2, 300, 100));
    expect(effect).toEqual({
      type: "pinch",
      before: [
        { x: 100, y: 100 },
        { x: 200, y: 100 },
      ],
      after: [
        { x: 100, y: 100 },
        { x: 300, y: 100 },
      ],
    });
  });

  it("stops pinching when a finger lifts", () => {
    const state = pointerUp(twoFingers(), 2);
    expect(pointerMove(state, touch(1, 120, 100)).effect).toBeNull();
  });

  it("forgets a cancelled finger", () => {
    expect(isTracked(pointerUp(twoFingers(), 1), 1)).toBe(false);
  });

  it("ignores pointers it never saw go down", () => {
    expect(pointerMove(idleGesture, touch(7, 10, 10))).toEqual({ state: idleGesture, effect: null });
  });
});

describe("mouse gestures", () => {
  it("leaves the plain left button free for drawing", () => {
    const state = pointerDown(idleGesture, mouse(0, 10, 10));
    expect(isTracked(state, 1)).toBe(false);
  });

  it("pans while dragging with the right button", () => {
    const state = pointerDown(idleGesture, mouse(2, 10, 10));
    expect(isTracked(state, 1)).toBe(true);
    const moved = pointerMove(state, mouse(2, 25, 5));
    expect(moved.effect).toEqual({ type: "pan", dx: 15, dy: -5 });
    expect(pointerMove(moved.state, mouse(2, 30, 5)).effect).toEqual({ type: "pan", dx: 5, dy: 0 });
  });

  it("pans while dragging with the left button and Space held", () => {
    const state = pointerDown(idleGesture, mouse(0, 10, 10, true));
    expect(pointerMove(state, mouse(0, 20, 10, true)).effect).toEqual({ type: "pan", dx: 10, dy: 0 });
  });

  it("stops panning when the button is released", () => {
    const state = pointerUp(pointerDown(idleGesture, mouse(2, 10, 10)), 1);
    expect(state.pan).toBeNull();
  });
});

describe("applyGesture", () => {
  const frame: Frame = { image: { width: 1600, height: 400 }, view: { width: 400, height: 400 } };

  it("applies a pan", () => {
    const viewport = { scale: 1, x: -600, y: 0 };
    expect(applyGesture(viewport, { type: "pan", dx: 50, dy: 0 }, frame)).toEqual({ scale: 1, x: -550, y: 0 });
  });

  it("applies a pinch", () => {
    const viewport = { scale: 0.25, x: 0, y: 150 };
    const effect = {
      type: "pinch",
      before: [
        { x: 150, y: 200 },
        { x: 250, y: 200 },
      ],
      after: [
        { x: 100, y: 200 },
        { x: 300, y: 200 },
      ],
    } as const;
    expect(applyGesture(viewport, effect, frame).scale).toBe(0.5);
  });
});
