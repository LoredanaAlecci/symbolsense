import { describe, expect, it } from "vitest";
import { appReducer, initialAppState, type AppState } from "./app-state";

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
    expect(state).toEqual({ screen: "marking", photo });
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
    expect(appReducer({ screen: "marking", photo }, { type: "retake" })).toEqual(initialAppState);
  });

  it("clears an old error when a new photo is chosen", () => {
    const state = appReducer({ screen: "home", error: "Oops." }, { type: "photo-chosen" });
    expect(state).toEqual({ screen: "loading" });
  });
});
