"use client";

import { useEffect, type RefObject } from "react";
import {
  idleGesture,
  isTracked,
  pointerDown,
  pointerMove,
  pointerUp,
  type GestureStep,
  type PointerInput,
} from "@/lib/gestures";
import { zoomAt, type Point } from "@/lib/viewport";
import { runGestureEffect, type GestureTargets } from "./run-gesture-effect";

const WHEEL_ZOOM_SPEED = 0.002;
const WHEEL_LINE_HEIGHT = 16;

function localPoint(canvas: HTMLCanvasElement, event: MouseEvent): Point {
  const rect = canvas.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

/** Every position the pointer went through since the last event. */
function pathPoints(canvas: HTMLCanvasElement, event: PointerEvent): Point[] {
  const coalesced = event.getCoalescedEvents?.() ?? [];
  return (coalesced.length > 0 ? coalesced : [event]).map((each) => localPoint(canvas, each));
}

function wheelFactor(event: WheelEvent): number {
  const lines = event.deltaMode === WheelEvent.DOM_DELTA_LINE;
  return Math.exp(-(lines ? event.deltaY * WHEEL_LINE_HEIGHT : event.deltaY) * WHEEL_ZOOM_SPEED);
}

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.closest("input, textarea, button, select") !== null;
}

/** Connects the canvas's pointer, wheel and keyboard events to the gesture state machine. */
export function useCanvasGestures(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  targets: GestureTargets,
) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const target = canvas;

    let gesture = idleGesture;
    let spaceHeld = false;

    const input = (event: PointerEvent): PointerInput => ({
      id: event.pointerId,
      pointerType: event.pointerType,
      button: event.button,
      point: localPoint(target, event),
      spaceHeld,
    });

    function apply({ state, effect }: GestureStep, points: () => readonly Point[]) {
      gesture = state;
      if (effect) runGestureEffect(effect, targets, points());
      target.style.cursor = gesture.pan ? "grabbing" : "";
    }

    function onPointerDown(event: PointerEvent) {
      apply(pointerDown(gesture, input(event)), () => []);
      if (isTracked(gesture, event.pointerId)) target.setPointerCapture(event.pointerId);
    }

    function onPointerMove(event: PointerEvent) {
      apply(pointerMove(gesture, input(event)), () => pathPoints(target, event));
    }

    function onPointerEnd(event: PointerEvent) {
      apply(pointerUp(gesture, event.pointerId, event.type === "pointercancel"), () => []);
    }

    function onWheel(event: WheelEvent) {
      event.preventDefault();
      const factor = wheelFactor(event);
      const focus = localPoint(target, event);
      targets.update((viewport, frame) => zoomAt(viewport, factor, focus, frame));
    }

    const onContextMenu = (event: Event) => event.preventDefault();

    function onKeyDown(event: KeyboardEvent) {
      if (event.code !== "Space" || isTyping(event.target)) return;
      spaceHeld = true;
      event.preventDefault();
    }

    function onKeyUp(event: KeyboardEvent) {
      if (event.code === "Space") spaceHeld = false;
    }

    const onBlur = () => {
      spaceHeld = false;
    };

    target.addEventListener("pointerdown", onPointerDown);
    target.addEventListener("pointermove", onPointerMove);
    target.addEventListener("pointerup", onPointerEnd);
    target.addEventListener("pointercancel", onPointerEnd);
    target.addEventListener("wheel", onWheel, { passive: false });
    target.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      target.removeEventListener("pointerdown", onPointerDown);
      target.removeEventListener("pointermove", onPointerMove);
      target.removeEventListener("pointerup", onPointerEnd);
      target.removeEventListener("pointercancel", onPointerEnd);
      target.removeEventListener("wheel", onWheel);
      target.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [canvasRef, targets]);
}
