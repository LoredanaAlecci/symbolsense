"use client";

import { useEffect, useReducer } from "react";
import { appReducer, initialAppState, type MarkingDraft } from "@/lib/app-state";
import { EXAMPLES } from "@/lib/examples";
import { requestExplanation } from "@/lib/explain-client";
import { loadPhoto } from "@/lib/image/load-photo";
import { photoFailure } from "@/lib/image/photo-error";
import type { ExampleId, ExplainRequest } from "@/lib/schemas";
import { ExplainingScreen } from "./ExplainingScreen";
import { FailedScreen } from "./FailedScreen";
import { HomeScreen } from "./HomeScreen";
import { LoadingScreen } from "./LoadingScreen";
import { MarkingScreen } from "./MarkingScreen";
import { ResultScreen } from "./ResultScreen";
import { useSettings } from "./use-settings";

/** The single page: home → loading → marking → explaining → result (or failed). */
// One branch per screen; the transitions themselves are tested in appReducer.
// fallow-ignore-next-line complexity
export function SymbolSenseApp() {
  const [state, dispatch] = useReducer(appReducer, initialAppState);
  const { language } = useSettings().settings;

  // The page's language follows the user's choice, for screen readers and hyphenation.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  async function openPhoto(read: () => Promise<Blob>, example?: ExampleId) {
    dispatch({ type: "photo-chosen" });
    try {
      dispatch({ type: "photo-loaded", photo: await loadPhoto(await read()), example });
    } catch (error) {
      dispatch({ type: "photo-failed", failure: photoFailure(error) });
    }
  }

  const handleFile = (file: File) => openPhoto(async () => file);

  // Examples go through the same resizing as a user's photo, so their marks line up.
  const handleExample = (example: ExampleId) =>
    openPhoto(async () => {
      const response = await fetch(EXAMPLES[example].src);
      if (!response.ok) throw new Error(`Example photo: HTTP ${response.status}`);
      return response.blob();
    }, example);

  // The reducer ignores the outcome if the user has moved on in the meantime.
  async function send(request: ExplainRequest) {
    const outcome = await requestExplanation(request);
    dispatch(
      outcome.ok
        ? { type: "explained", request, response: outcome.response }
        : { type: "explain-failed", request, failure: outcome.failure },
    );
  }

  function explain(request: ExplainRequest, draft: MarkingDraft, preview: string) {
    dispatch({ type: "explain", request, draft, preview });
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
      return <HomeScreen error={state.error} onFile={handleFile} onExample={handleExample} />;
    case "loading":
      return <LoadingScreen />;
    case "marking":
      return (
        <MarkingScreen
          photo={state.photo}
          example={state.example}
          draft={state.draft}
          onRetake={newPhoto}
          onExplain={explain}
        />
      );
    case "explaining":
      return <ExplainingScreen photo={state.photo} request={state.request} preview={state.preview} />;
    case "result":
      return (
        <ResultScreen
          photo={state.photo}
          request={state.request}
          preview={state.preview}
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
          preview={state.preview}
          failure={state.failure}
          onRetry={() => askAgain(state.request)}
          onAdjustMarks={adjustMarks}
        />
      );
  }
}
