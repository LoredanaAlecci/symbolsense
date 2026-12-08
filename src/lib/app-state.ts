/** The single page's screens and how the user moves between them. */
import { exampleDraft } from "./examples";
import type { Question } from "./explain";
import type { ExplainFailure } from "./explain-client";
import type { PhotoFailure } from "./image/photo-error";
import type { ExampleId, ExplainRequest, ExplainResponse } from "./schemas";
import type { Stroke } from "./strokes";

/** What the user set up on the marking screen, kept so they can go back and adjust it. */
export interface MarkingDraft {
  strokes: readonly Stroke[];
  question: Question;
  note: string;
}

/** The photo being worked on, and the example it comes from, if any. */
interface Photo {
  photo: HTMLCanvasElement;
  example: ExampleId | null;
}

/** A request on its way or answered, with what is needed to repeat or adjust it. */
interface Asked extends Photo {
  draft: MarkingDraft;
  request: ExplainRequest;
  /** The marked image as a data URL, for the thumbnail (examples send no image). */
  preview: string;
}

export type AppState =
  | { screen: "home"; error: PhotoFailure | null }
  | { screen: "loading" }
  | ({ screen: "marking"; draft: MarkingDraft | null } & Photo)
  | ({ screen: "explaining" } & Asked)
  | ({ screen: "result"; response: ExplainResponse } & Asked)
  | ({ screen: "failed"; failure: ExplainFailure } & Asked);

type AppAction =
  | { type: "photo-chosen" }
  | { type: "photo-loaded"; photo: HTMLCanvasElement; example?: ExampleId }
  | { type: "photo-failed"; failure: PhotoFailure }
  | { type: "retake" }
  | { type: "explain"; request: ExplainRequest; draft: MarkingDraft; preview: string }
  | { type: "ask-again"; request: ExplainRequest }
  | { type: "explained"; request: ExplainRequest; response: ExplainResponse }
  | { type: "explain-failed"; request: ExplainRequest; failure: ExplainFailure }
  | { type: "adjust-marks" }
  | { type: "circle-another" };

export const initialAppState: AppState = { screen: "home", error: null };

type Explaining = Extract<AppState, { screen: "explaining" }>;
type Answered = Extract<AppState, { screen: "result" | "failed" }>;

function asked({ photo, example, draft, request, preview }: Asked): Asked {
  return { photo, example, draft, request, preview };
}

function finishExplaining(state: Explaining, action: Extract<AppAction, { type: "explained" | "explain-failed" }>): AppState {
  return action.type === "explained"
    ? { screen: "result", ...asked(state), response: action.response }
    : { screen: "failed", ...asked(state), failure: action.failure };
}

function leaveAnswer(state: Answered, action: Extract<AppAction, { type: "ask-again" | "adjust-marks" | "circle-another" }>): AppState {
  const { photo, example } = state;
  switch (action.type) {
    // "Try again" and "Explain the whole formula": same photo and marks, new request.
    case "ask-again":
      return { screen: "explaining", ...asked(state), request: action.request };
    // Back to the photo with the same marks, question and note (for example, after "unclear_mark").
    case "adjust-marks":
      return { screen: "marking", photo, example, draft: state.draft };
    // "Circle another symbol": the same photo, starting fresh (SPEC 4.3).
    case "circle-another":
      return state.screen === "result" ? { screen: "marking", photo, example, draft: null } : state;
  }
}

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "photo-chosen":
      return { screen: "loading" };
    // An example starts with its own mark already drawn.
    case "photo-loaded": {
      const example = action.example ?? null;
      const draft = example && exampleDraft(example);
      return state.screen === "loading" ? { screen: "marking", photo: action.photo, example, draft } : state;
    }
    case "photo-failed":
      return { screen: "home", error: action.failure };
    case "retake":
      return initialAppState;
    case "explain": {
      const { request, draft, preview } = action;
      return state.screen === "marking"
        ? { screen: "explaining", photo: state.photo, example: state.example, draft, request, preview }
        : state;
    }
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
