"use client";

import { useReducer } from "react";
import { appReducer, initialAppState, type MarkingDraft } from "@/lib/app-state";
import { requestExplanation } from "@/lib/explain-client";
import { loadPhoto } from "@/lib/image/load-photo";
import type { ExplainRequest } from "@/lib/schemas";
import { ExplainingScreen } from "./ExplainingScreen";
import { FailedScreen } from "./FailedScreen";
import { HomeScreen } from "./HomeScreen";
import { LoadingScreen } from "./LoadingScreen";
import { MarkingScreen } from "./MarkingScreen";
import { photoErrorMessage } from "./photo-error-message";
import { ResultScreen } from "./ResultScreen";

/** The single page: home → loading → marking → explaining → result (or failed). */
// One branch per screen; the transitions themselves are tested in appReducer.
// fallow-ignore-next-line complexity
export function SymbolSenseApp() {
  const [state, dispatch] = useReducer(appReducer, initialAppState);

  async function handleFile(file: File) {
    dispatch({ type: "photo-chosen" });
    try {
      dispatch({ type: "photo-loaded", photo: await loadPhoto(file) });
    } catch (error) {
      dispatch({ type: "photo-failed", message: photoErrorMessage(error) });
    }
  }

  // The reducer ignores the outcome if the user has moved on in the meantime.
  async function send(request: ExplainRequest) {
    const outcome = await requestExplanation(request);
    dispatch(
      outcome.ok
        ? { type: "explained", request, response: outcome.response }
        : { type: "explain-failed", request, message: outcome.message },
    );
  }

  function explain(request: ExplainRequest, draft: MarkingDraft) {
    dispatch({ type: "explain", request, draft });
    void send(request);
  }

  function askAgain(request: ExplainRequest) {
    dispatch({ type: "ask-again", request });
    void send(request);
  }

  const newPhoto = () => dispatch({ type: "retake" });
  const adjustMarks = () => dispatch({ type: "adjust-marks" });

  switch (state.screen) {
    case "home":
      return <HomeScreen error={state.error} onFile={handleFile} />;
    case "loading":
      return <LoadingScreen />;
    case "marking":
      return <MarkingScreen photo={state.photo} draft={state.draft} onRetake={newPhoto} onExplain={explain} />;
    case "explaining":
      return <ExplainingScreen photo={state.photo} request={state.request} />;
    case "result":
      return (
        <ResultScreen
          photo={state.photo}
          request={state.request}
          response={state.response}
          onAskAgain={askAgain}
          onAdjustMarks={adjustMarks}
          onCircleAnother={() => dispatch({ type: "circle-another" })}
          onNewPhoto={newPhoto}
        />
      );
    case "failed":
      return (
        <FailedScreen
          photo={state.photo}
          request={state.request}
          message={state.message}
          onRetry={() => askAgain(state.request)}
          onAdjustMarks={adjustMarks}
        />
      );
  }
}
