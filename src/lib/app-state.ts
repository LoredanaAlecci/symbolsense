/** The single page's screens and how the user moves between them. */

export type AppState =
  | { screen: "home"; error: string | null }
  | { screen: "loading" }
  | { screen: "marking"; photo: HTMLCanvasElement };

type AppAction =
  | { type: "photo-chosen" }
  | { type: "photo-loaded"; photo: HTMLCanvasElement }
  | { type: "photo-failed"; message: string }
  | { type: "retake" };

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
  }
}
