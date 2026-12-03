import { describe, expect, it } from "vitest";
import {
  applyGesture,
  idleGesture,
  isTracked,
  isViewportEffect,
  pointerDown,
  pointerMove,
  pointerUp,
  type GestureState,
  type GestureStep,
  type PointerInput,
} from "./gestures";
import type { Frame } from "./viewport";

function touch(id: number, x: number, y: number, pointerType = "touch"): PointerInput {
  return { id, pointerType, button: 0, point: { x, y }, spaceHeld: false };
}

function mouse(button: number, x: number, y: number, spaceHeld = false): PointerInput {
  return { id: 1, pointerType: "mouse", button, point: { x, y }, spaceHeld };
}

/** Runs pointer events in order and returns every step. */
function run(...events: ((state: GestureState) => GestureStep)[]): GestureStep[] {
  const steps: GestureStep[] = [];
  let state = idleGesture;
  for (const event of events) {
    const step = event(state);
    steps.push(step);
    state = step.state;
  }
  return steps;
}

const down = (input: PointerInput) => (state: GestureState) => pointerDown(state, input);
const move = (input: PointerInput) => (state: GestureState) => pointerMove(state, input);
const up = (id: number, cancelled = false) => (state: GestureState) => pointerUp(state, id, cancelled);

const effects = (steps: GestureStep[]) => steps.map((step) => step.effect?.type ?? null);

describe("drawing with one finger", () => {
  it("starts, extends and ends a mark", () => {
    const steps = run(down(touch(1, 10, 10)), move(touch(1, 20, 15)), up(1));
    expect(steps[0].effect).toEqual({ type: "stroke-start", point: { x: 10, y: 10 } });
    expect(steps[1].effect).toEqual({ type: "stroke-point", point: { x: 20, y: 15 } });
    expect(steps[2].effect).toEqual({ type: "stroke-end" });
    expect(steps[2].state).toEqual(idleGesture);
  });

  it("draws with a pen too", () => {
    expect(effects(run(down(touch(1, 0, 0, "pen"))))).toEqual(["stroke-start"]);
  });

  it("discards the mark when the system cancels the pointer", () => {
    expect(effects(run(down(touch(1, 0, 0)), up(1, true)))).toEqual(["stroke-start", "stroke-cancel"]);
  });
});

describe("two fingers", () => {
  it("cancel the mark in progress and start a pinch", () => {
    const steps = run(
      down(touch(1, 100, 100)),
      move(touch(1, 110, 100)),
      down(touch(2, 200, 100)),
      move(touch(2, 300, 100)),
    );
    expect(effects(steps)).toEqual(["stroke-start", "stroke-point", "stroke-cancel", "pinch"]);
    expect(steps[3].effect).toEqual({
      type: "pinch",
      before: [
        { x: 110, y: 100 },
        { x: 200, y: 100 },
      ],
      after: [
        { x: 110, y: 100 },
        { x: 300, y: 100 },
      ],
    });
  });

  it("leave the remaining finger unable to draw until every finger lifts", () => {
    const steps = run(
      down(touch(1, 100, 100)),
      down(touch(2, 200, 100)),
      up(2),
      move(touch(1, 150, 120)),
      down(touch(3, 50, 50)),
      up(1),
      up(3),
      down(touch(4, 10, 10)),
    );
    expect(effects(steps)).toEqual([
      "stroke-start",
      "stroke-cancel",
      null,
      null,
      null,
      null,
      null,
      "stroke-start",
    ]);
  });

  it("forget a cancelled finger", () => {
    const [, second, third] = run(down(touch(1, 0, 0)), down(touch(2, 5, 5)), up(1, true));
    expect(isTracked(second.state, 1)).toBe(true);
    expect(isTracked(third.state, 1)).toBe(false);
  });
});

describe("mouse", () => {
  it("draws with the left button", () => {
    const steps = run(down(mouse(0, 10, 10)), move(mouse(0, 30, 10)), up(1));
    expect(effects(steps)).toEqual(["stroke-start", "stroke-point", "stroke-end"]);
    expect(isTracked(steps[0].state, 1)).toBe(true);
  });

  it("pans while dragging with the right button", () => {
    const steps = run(down(mouse(2, 10, 10)), move(mouse(2, 25, 5)), move(mouse(2, 30, 5)), up(1));
    expect(steps[1].effect).toEqual({ type: "pan", dx: 15, dy: -5 });
    expect(steps[2].effect).toEqual({ type: "pan", dx: 5, dy: 0 });
    expect(steps[3].state.pan).toBeNull();
  });

  it("pans instead of drawing while Space is held", () => {
    const steps = run(down(mouse(0, 10, 10, true)), move(mouse(0, 20, 10, true)));
    expect(effects(steps)).toEqual([null, "pan"]);
  });

  it("ignores other buttons", () => {
    expect(effects(run(down(mouse(1, 10, 10))))).toEqual([null]);
  });
});

it("ignores pointers it never saw go down", () => {
  expect(pointerMove(idleGesture, touch(7, 10, 10))).toEqual({ state: idleGesture, effect: null });
  expect(pointerUp(idleGesture, 7)).toEqual({ state: idleGesture, effect: null });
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

  it("tells viewport effects apart from mark effects", () => {
    expect(isViewportEffect({ type: "pan", dx: 0, dy: 0 })).toBe(true);
    expect(isViewportEffect({ type: "stroke-end" })).toBe(false);
  });
});
