import { describe, expect, it } from "vitest";
import { appReducer, initialAppState, type AppState, type MarkingDraft } from "./app-state";
import { EXAMPLES } from "./examples";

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
    expect(state).toEqual({ screen: "marking", photo, example: null, draft: null });
  });

  it("ignores a photo that arrives after the user left the loading screen", () => {
    const home: AppState = { screen: "home", error: null };
    expect(appReducer(home, { type: "photo-loaded", photo })).toBe(home);
  });

  it("goes back home with the reason when the photo cannot be used", () => {
    expect(appReducer({ screen: "loading" }, { type: "photo-failed", failure: "unsupported" })).toEqual({
      screen: "home",
      error: "unsupported",
    });
  });

  it("goes back home without an error on retake", () => {
    expect(appReducer({ screen: "marking", photo, example: null, draft: null }, { type: "retake" })).toEqual(initialAppState);
  });

  it("clears an old error when a new photo is chosen", () => {
    const state = appReducer({ screen: "home", error: "too_large" }, { type: "photo-chosen" });
    expect(state).toEqual({ screen: "loading" });
  });
});

describe("explaining", () => {
  const request = { image: "data:image/jpeg;base64,AAAA", mode: "symbol", language: "en", question: "meaning" } as const;
  const draft: MarkingDraft = { strokes: [{ points: [{ x: 1, y: 2 }], width: 3 }], question: "why", note: "mean?" };
  const response = { status: "unclear_mark", message: "Circle it a bit wider." } as const;
  const preview = "data:image/jpeg;base64,BBBB";
  const marking: AppState = { screen: "marking", photo, example: null, draft: null };
  const explaining: AppState = { screen: "explaining", photo, example: null, draft, request, preview };
  const result: AppState = { ...explaining, screen: "result", response };
  const failed: AppState = { ...explaining, screen: "failed", failure: "offline" };

  it("sends the request and remembers the marks", () => {
    expect(appReducer(marking, { type: "explain", request, draft, preview })).toEqual(explaining);
  });

  it("shows the answer", () => {
    expect(appReducer(explaining, { type: "explained", request, response })).toEqual(result);
  });

  it("shows a failure with its reason", () => {
    expect(appReducer(explaining, { type: "explain-failed", request, failure: "offline" })).toEqual(failed);
  });

  it("ignores answers for a request the user has left behind", () => {
    const otherRequest = { ...request };
    expect(appReducer(explaining, { type: "explained", request: otherRequest, response })).toBe(explaining);
    expect(appReducer(marking, { type: "explained", request, response })).toBe(marking);
    expect(appReducer(marking, { type: "explain-failed", request, failure: "offline" })).toBe(marking);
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
    expect(appReducer(state, { type: "adjust-marks" })).toEqual({ screen: "marking", photo, example: null, draft });
  });

  it("starts with clean marks to circle another symbol", () => {
    expect(appReducer(result, { type: "circle-another" })).toEqual(marking);
  });

  it("ignores actions outside their screens", () => {
    expect(appReducer(initialAppState, { type: "explain", request, draft, preview })).toBe(initialAppState);
    expect(appReducer(marking, { type: "ask-again", request })).toBe(marking);
    expect(appReducer(explaining, { type: "adjust-marks" })).toBe(explaining);
    expect(appReducer(failed, { type: "circle-another" })).toBe(failed);
  });
});

describe("examples", () => {
  const request = { exampleId: "example-2", mode: "symbol", language: "en" } as const;
  const response = { status: "no_formula", message: "?" } as const;

  it("opens an example with its own mark drawn", () => {
    const state = appReducer({ screen: "loading" }, { type: "photo-loaded", photo, example: "example-2" });
    expect(state).toEqual({
      screen: "marking",
      photo,
      example: "example-2",
      draft: { strokes: [EXAMPLES["example-2"].mark], question: "meaning", note: "" },
    });
  });

  it("remembers the example through the answer and back", () => {
    const marking = appReducer({ screen: "loading" }, { type: "photo-loaded", photo, example: "example-2" });
    if (marking.screen !== "marking" || !marking.draft) throw new Error("expected marking");
    const explaining = appReducer(marking, { type: "explain", request, draft: marking.draft, preview: "p" });
    const result = appReducer(explaining, { type: "explained", request, response });
    expect(appReducer(result, { type: "circle-another" })).toEqual({ screen: "marking", photo, example: "example-2", draft: null });
    expect(appReducer(result, { type: "adjust-marks" })).toMatchObject({ screen: "marking", example: "example-2" });
  });
});
