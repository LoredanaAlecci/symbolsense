/**
 * Pure state machine that turns pointer events into viewport gestures:
 * - touch: two fingers pinch and pan (one finger is reserved for drawing);
 * - mouse: dragging with the right button, or the left one while Space is
 *   held, pans (the plain left button is reserved for drawing).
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
  touches: ReadonlyMap<number, Point>;
  pan: { id: number; last: Point } | null;
}

type GestureEffect =
  | { type: "pan"; dx: number; dy: number }
  | { type: "pinch"; before: PointerPair; after: PointerPair };

export const idleGesture: GestureState = { touches: new Map(), pan: null };

function startsMousePan({ button, spaceHeld }: PointerInput): boolean {
  return button === RIGHT_BUTTON || (button === LEFT_BUTTON && spaceHeld);
}

/** Whether the canvas should capture this pointer. */
export function isTracked(state: GestureState, id: number): boolean {
  return state.pan?.id === id || state.touches.has(id);
}

export function pointerDown(state: GestureState, input: PointerInput): GestureState {
  if (input.pointerType !== "mouse") {
    return { ...state, touches: new Map(state.touches).set(input.id, input.point) };
  }
  return startsMousePan(input) ? { ...state, pan: { id: input.id, last: input.point } } : state;
}

function touchPair(touches: ReadonlyMap<number, Point>): PointerPair {
  const [first, second] = touches.values();
  return [first, second];
}

export function pointerMove(
  state: GestureState,
  { id, point }: PointerInput,
): { state: GestureState; effect: GestureEffect | null } {
  if (state.pan?.id === id) {
    const effect = { type: "pan", dx: point.x - state.pan.last.x, dy: point.y - state.pan.last.y } as const;
    return { state: { ...state, pan: { id, last: point } }, effect };
  }
  if (!state.touches.has(id)) {
    return { state, effect: null };
  }
  const touches = new Map(state.touches).set(id, point);
  const effect =
    touches.size === 2
      ? ({ type: "pinch", before: touchPair(state.touches), after: touchPair(touches) } as const)
      : null;
  return { state: { ...state, touches }, effect };
}

export function pointerUp(state: GestureState, id: number): GestureState {
  const touches = new Map(state.touches);
  touches.delete(id);
  return { touches, pan: state.pan?.id === id ? null : state.pan };
}

export function applyGesture(viewport: Viewport, effect: GestureEffect, frame: Frame): Viewport {
  return effect.type === "pan"
    ? panBy(viewport, effect.dx, effect.dy, frame)
    : pinch(viewport, effect.before, effect.after, frame);
}
