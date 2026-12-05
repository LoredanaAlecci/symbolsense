import { describe, expect, it } from "vitest";
import { appReducer, initialAppState, type AppState, type MarkingDraft } from "./app-state";

const photo = { width: 10, height: 10 } as HTMLCanvasElement;

describe("appReducer", () => {
  it("starts at home without an error", () => {
    expect(initialAppState).toEqual({ screen: "home", error: null });
  });

  it("shows the loading screen while a photo is read", () => {
    expect(appReducer(initialAppState, { type: "photo-chosen" })).toEqual({ screen: "loading" });
  });

  it("moves to marking once the photo is ready", () => {
    const state = appReducer({ screen: "loading" }, { type: "photo-loaded", photo });
    expect(state).toEqual({ screen: "marking", photo, draft: null });
  });

  it("ignores a photo that arrives after the user left the loading screen", () => {
    const home: AppState = { screen: "home", error: null };
    expect(appReducer(home, { type: "photo-loaded", photo })).toBe(home);
  });

  it("goes back home with a message when the photo cannot be used", () => {
    expect(appReducer({ screen: "loading" }, { type: "photo-failed", message: "Oops." })).toEqual({
      screen: "home",
      error: "Oops.",
    });
  });

  it("goes back home without an error on retake", () => {
    expect(appReducer({ screen: "marking", photo, draft: null }, { type: "retake" })).toEqual(initialAppState);
  });

  it("clears an old error when a new photo is chosen", () => {
    const state = appReducer({ screen: "home", error: "Oops." }, { type: "photo-chosen" });
    expect(state).toEqual({ screen: "loading" });
  });
});

describe("explaining", () => {
  const request = { image: "data:image/jpeg;base64,AAAA", mode: "symbol", language: "en", question: "meaning" } as const;
  const draft: MarkingDraft = { strokes: [{ points: [{ x: 1, y: 2 }], width: 3 }], question: "why", note: "mean?" };
  const response = { status: "unclear_mark", message: "Circle it a bit wider." } as const;
  const marking: AppState = { screen: "marking", photo, draft: null };
  const explaining: AppState = { screen: "explaining", photo, draft, request };
  const result: AppState = { ...explaining, screen: "result", response };
  const failed: AppState = { ...explaining, screen: "failed", message: "Offline." };

  it("sends the request and remembers the marks", () => {
    expect(appReducer(marking, { type: "explain", request, draft })).toEqual(explaining);
  });

  it("shows the answer", () => {
    expect(appReducer(explaining, { type: "explained", request, response })).toEqual(result);
  });

  it("shows a failure with its message", () => {
    expect(appReducer(explaining, { type: "explain-failed", request, message: "Offline." })).toEqual(failed);
  });

  it("ignores answers for a request the user has left behind", () => {
    const otherRequest = { ...request };
    expect(appReducer(explaining, { type: "explained", request: otherRequest, response })).toBe(explaining);
    expect(appReducer(marking, { type: "explained", request, response })).toBe(marking);
    expect(appReducer(marking, { type: "explain-failed", request, message: "Offline." })).toBe(marking);
  });

  it.each([
    ["a failure", failed],
    ["an answer", result],
  ])("asks again after %s, keeping the photo and marks", (_label, state) => {
    const whole = { image: request.image, mode: "full", language: "en" } as const;
    expect(appReducer(state, { type: "ask-again", request: whole })).toEqual({ ...explaining, request: whole });
  });

  it.each([
    ["an answer", result],
    ["a failure", failed],
  ])("goes back to adjust the marks after %s, keeping them", (_label, state) => {
    expect(appReducer(state, { type: "adjust-marks" })).toEqual({ screen: "marking", photo, draft });
  });

  it("starts with clean marks to circle another symbol", () => {
    expect(appReducer(result, { type: "circle-another" })).toEqual(marking);
  });

  it("ignores actions outside their screens", () => {
    expect(appReducer(initialAppState, { type: "explain", request, draft })).toBe(initialAppState);
    expect(appReducer(marking, { type: "ask-again", request })).toBe(marking);
    expect(appReducer(explaining, { type: "adjust-marks" })).toBe(explaining);
    expect(appReducer(failed, { type: "circle-another" })).toBe(failed);
  });
});
