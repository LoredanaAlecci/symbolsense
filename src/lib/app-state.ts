/** The single page's screens and how the user moves between them. */
import type { Question } from "./explain";
import type { ExplainRequest, ExplainResponse } from "./schemas";
import type { Stroke } from "./strokes";

/** What the user set up on the marking screen, kept so they can go back and adjust it. */
export interface MarkingDraft {
  strokes: readonly Stroke[];
  question: Question;
  note: string;
}

/** A request on its way or answered, with what is needed to repeat or adjust it. */
interface Asked {
  photo: HTMLCanvasElement;
  draft: MarkingDraft;
  request: ExplainRequest;
}

export type AppState =
  | { screen: "home"; error: string | null }
  | { screen: "loading" }
  | { screen: "marking"; photo: HTMLCanvasElement; draft: MarkingDraft | null }
  | ({ screen: "explaining" } & Asked)
  | ({ screen: "result"; response: ExplainResponse } & Asked)
  | ({ screen: "failed"; message: string } & Asked);

type AppAction =
  | { type: "photo-chosen" }
  | { type: "photo-loaded"; photo: HTMLCanvasElement }
  | { type: "photo-failed"; message: string }
  | { type: "retake" }
  | { type: "explain"; request: ExplainRequest; draft: MarkingDraft }
  | { type: "ask-again"; request: ExplainRequest }
  | { type: "explained"; request: ExplainRequest; response: ExplainResponse }
  | { type: "explain-failed"; request: ExplainRequest; message: string }
  | { type: "adjust-marks" }
  | { type: "circle-another" };

export const initialAppState: AppState = { screen: "home", error: null };

type Explaining = Extract<AppState, { screen: "explaining" }>;
type Answered = Extract<AppState, { screen: "result" | "failed" }>;

function asked({ photo, draft, request }: Asked): Asked {
  return { photo, draft, request };
}

function finishExplaining(state: Explaining, action: Extract<AppAction, { type: "explained" | "explain-failed" }>): AppState {
  return action.type === "explained"
    ? { screen: "result", ...asked(state), response: action.response }
    : { screen: "failed", ...asked(state), message: action.message };
}

function leaveAnswer(state: Answered, action: Extract<AppAction, { type: "ask-again" | "adjust-marks" | "circle-another" }>): AppState {
  switch (action.type) {
    // "Try again" and "Explain the whole formula": same photo and marks, new request.
    case "ask-again":
      return { screen: "explaining", ...asked(state), request: action.request };
    // Back to the photo with the same marks, question and note (for example, after "unclear_mark").
    case "adjust-marks":
      return { screen: "marking", photo: state.photo, draft: state.draft };
    // "Circle another symbol": the same photo, starting fresh (SPEC 4.3).
    case "circle-another":
      return state.screen === "result" ? { screen: "marking", photo: state.photo, draft: null } : state;
  }
}

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "photo-chosen":
      return { screen: "loading" };
    case "photo-loaded":
      return state.screen === "loading" ? { screen: "marking", photo: action.photo, draft: null } : state;
    case "photo-failed":
      return { screen: "home", error: action.message };
    case "retake":
      return initialAppState;
    case "explain":
      return state.screen === "marking"
        ? { screen: "explaining", photo: state.photo, draft: action.draft, request: action.request }
        : state;
    // Answers for a request the user has already left behind are ignored.
    case "explained":
    case "explain-failed":
      return state.screen === "explaining" && state.request === action.request ? finishExplaining(state, action) : state;
    case "ask-again":
    case "adjust-marks":
    case "circle-another":
      return state.screen === "result" || state.screen === "failed" ? leaveAnswer(state, action) : state;
  }
}
