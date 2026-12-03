/**
 * Pure state machine that turns pointer events into canvas gestures:
 * - one finger, a pen or the left mouse button draws a mark;
 * - two fingers pinch and pan; a second finger cancels the mark in progress,
 *   and no finger draws again until every finger has been lifted;
 * - dragging with the right mouse button, or the left one while Space is
 *   held, pans.
 */
import { panBy, pinch, type Frame, type Point, type PointerPair, type Viewport } from "./viewport";

const RIGHT_BUTTON = 2;
const LEFT_BUTTON = 0;

export interface PointerInput {
  id: number;
  pointerType: string;
  button: number;
  point: Point;
  spaceHeld: boolean;
}

export interface GestureState {
  /** Fingers and pens currently down, by pointer id. */
  touches: ReadonlyMap<number, Point>;
  pan: { id: number; last: Point } | null;
  /** The pointer drawing the mark in progress. */
  drawing: number | null;
  /** Set by a multi-finger gesture; cleared once every finger is lifted. */
  drawLocked: boolean;
}

type ViewportEffect =
  | { type: "pan"; dx: number; dy: number }
  | { type: "pinch"; before: PointerPair; after: PointerPair };

type StrokeEffect =
  | { type: "stroke-start"; point: Point }
  | { type: "stroke-point"; point: Point }
  | { type: "stroke-end" }
  | { type: "stroke-cancel" };

export type GestureEffect = ViewportEffect | StrokeEffect;

export interface GestureStep {
  state: GestureState;
  effect: GestureEffect | null;
}

export const idleGesture: GestureState = {
  touches: new Map(),
  pan: null,
  drawing: null,
  drawLocked: false,
};

function startsMousePan({ button, spaceHeld }: PointerInput): boolean {
  return button === RIGHT_BUTTON || (button === LEFT_BUTTON && spaceHeld);
}

/** Whether the canvas should capture this pointer. */
export function isTracked(state: GestureState, id: number): boolean {
  return state.pan?.id === id || state.drawing === id || state.touches.has(id);
}

function mouseDown(state: GestureState, input: PointerInput): GestureStep {
  if (startsMousePan(input)) {
    return { state: { ...state, pan: { id: input.id, last: input.point } }, effect: null };
  }
  if (input.button !== LEFT_BUTTON || state.drawing !== null) {
    return { state, effect: null };
  }
  return {
    state: { ...state, drawing: input.id },
    effect: { type: "stroke-start", point: input.point },
  };
}

function touchDown(state: GestureState, { id, point }: PointerInput): GestureStep {
  const touches = new Map(state.touches).set(id, point);
  if (touches.size === 1 && !state.drawLocked) {
    return { state: { ...state, touches, drawing: id }, effect: { type: "stroke-start", point } };
  }
  const effect = state.drawing === null ? null : ({ type: "stroke-cancel" } as const);
  return { state: { ...state, touches, drawing: null, drawLocked: true }, effect };
}

export function pointerDown(state: GestureState, input: PointerInput): GestureStep {
  return input.pointerType === "mouse" ? mouseDown(state, input) : touchDown(state, input);
}

function touchPair(touches: ReadonlyMap<number, Point>): PointerPair {
  const [first, second] = touches.values();
  return [first, second];
}

function withTouch(state: GestureState, id: number, point: Point): ReadonlyMap<number, Point> {
  return state.touches.has(id) ? new Map(state.touches).set(id, point) : state.touches;
}

export function pointerMove(state: GestureState, { id, point }: PointerInput): GestureStep {
  if (state.pan?.id === id) {
    const effect = { type: "pan", dx: point.x - state.pan.last.x, dy: point.y - state.pan.last.y } as const;
    return { state: { ...state, pan: { id, last: point } }, effect };
  }
  const touches = withTouch(state, id, point);
  if (state.drawing === id) {
    return { state: { ...state, touches }, effect: { type: "stroke-point", point } };
  }
  const effect =
    state.touches.has(id) && touches.size === 2
      ? ({ type: "pinch", before: touchPair(state.touches), after: touchPair(touches) } as const)
      : null;
  return { state: { ...state, touches }, effect };
}

/** A pointer lifted (`cancelled` false) or taken over by the system (`cancelled` true). */
export function pointerUp(state: GestureState, id: number, cancelled = false): GestureStep {
  const touches = new Map(state.touches);
  touches.delete(id);
  const next: GestureState = {
    touches,
    pan: state.pan?.id === id ? null : state.pan,
    drawing: state.drawing === id ? null : state.drawing,
    drawLocked: touches.size > 0 && state.drawLocked,
  };
  if (state.drawing !== id) {
    return { state: next, effect: null };
  }
  return { state: next, effect: { type: cancelled ? "stroke-cancel" : "stroke-end" } };
}

export function isViewportEffect(effect: GestureEffect): effect is ViewportEffect {
  return effect.type === "pan" || effect.type === "pinch";
}

export function applyGesture(viewport: Viewport, effect: ViewportEffect, frame: Frame): Viewport {
  return effect.type === "pan"
    ? panBy(viewport, effect.dx, effect.dy, frame)
    : pinch(viewport, effect.before, effect.after, frame);
}
