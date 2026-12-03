"use client";

import { useEffect, type RefObject } from "react";
import {
  applyGesture,
  idleGesture,
  isTracked,
  pointerDown,
  pointerMove,
  pointerUp,
  type PointerInput,
} from "@/lib/gestures";
import { zoomAt, type Point } from "@/lib/viewport";
import type { ViewportUpdate } from "./use-viewport";

const WHEEL_ZOOM_SPEED = 0.002;
const WHEEL_LINE_HEIGHT = 16;

function localPoint(canvas: HTMLCanvasElement, event: MouseEvent): Point {
  const rect = canvas.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

function wheelFactor(event: WheelEvent): number {
  const lines = event.deltaMode === WheelEvent.DOM_DELTA_LINE;
  return Math.exp(-(lines ? event.deltaY * WHEEL_LINE_HEIGHT : event.deltaY) * WHEEL_ZOOM_SPEED);
}

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.closest("input, textarea, button, select") !== null;
}

/** Connects the canvas's pointer, wheel and keyboard events to the gesture state machine. */
export function useViewportGestures(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  update: (change: ViewportUpdate) => void,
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

    const showGrab = () => {
      target.style.cursor = gesture.pan ? "grabbing" : "";
    };

    function onPointerDown(event: PointerEvent) {
      gesture = pointerDown(gesture, input(event));
      if (isTracked(gesture, event.pointerId)) target.setPointerCapture(event.pointerId);
      showGrab();
    }

    function onPointerMove(event: PointerEvent) {
      const result = pointerMove(gesture, input(event));
      gesture = result.state;
      const { effect } = result;
      if (effect) update((viewport, frame) => applyGesture(viewport, effect, frame));
    }

    function onPointerEnd(event: PointerEvent) {
      gesture = pointerUp(gesture, event.pointerId);
      showGrab();
    }

    function onWheel(event: WheelEvent) {
      event.preventDefault();
      const factor = wheelFactor(event);
      const focus = localPoint(target, event);
      update((viewport, frame) => zoomAt(viewport, factor, focus, frame));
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
  }, [canvasRef, update]);
}
