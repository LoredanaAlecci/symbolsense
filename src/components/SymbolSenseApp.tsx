"use client";

import { useReducer } from "react";
import { appReducer, initialAppState } from "@/lib/app-state";
import { loadPhoto } from "@/lib/image/load-photo";
import { HomeScreen } from "./HomeScreen";
import { LoadingScreen } from "./LoadingScreen";
import { MarkingScreen } from "./MarkingScreen";
import { photoErrorMessage } from "./photo-error-message";

/** The single page: home → loading → marking. */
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

  switch (state.screen) {
    case "home":
      return <HomeScreen error={state.error} onFile={handleFile} />;
    case "loading":
      return <LoadingScreen />;
    case "marking":
      return <MarkingScreen photo={state.photo} onRetake={() => dispatch({ type: "retake" })} />;
  }
}
