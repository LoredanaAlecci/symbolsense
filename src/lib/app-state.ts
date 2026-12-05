/** The single page's screens and how the user moves between them. */
import type { ExplainRequest } from "./schemas";

export type AppState =
  | { screen: "home"; error: string | null }
  | { screen: "loading" }
  | { screen: "marking"; photo: HTMLCanvasElement }
  | { screen: "preview"; photo: HTMLCanvasElement; request: ExplainRequest };

type AppAction =
  | { type: "photo-chosen" }
  | { type: "photo-loaded"; photo: HTMLCanvasElement }
  | { type: "photo-failed"; message: string }
  | { type: "retake" }
  | { type: "explain"; request: ExplainRequest }
  | { type: "back-to-marking" };

export const initialAppState: AppState = { screen: "home", error: null };

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "photo-chosen":
      return { screen: "loading" };
    case "photo-loaded":
      return state.screen === "loading" ? { screen: "marking", photo: action.photo } : state;
    case "photo-failed":
      return { screen: "home", error: action.message };
    case "retake":
      return initialAppState;
    case "explain":
      return state.screen === "marking" ? { screen: "preview", photo: state.photo, request: action.request } : state;
    case "back-to-marking":
      return state.screen === "preview" ? { screen: "marking", photo: state.photo } : state;
  }
}
