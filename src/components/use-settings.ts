"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { parseSettings, SETTINGS_STORAGE_KEY, type Settings } from "@/lib/settings";

// Tells this tab's subscribers about its own writes; "storage" only covers other tabs.
const CHANGE_EVENT = "symbolsense:settings-change";

function readStored(): string | null {
  try {
    return window.localStorage.getItem(SETTINGS_STORAGE_KEY);
  } catch {
    return null; // Storage blocked (for example, some private modes).
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** Explanation language and level, remembered in localStorage. */
export function useSettings() {
  // The raw string is the snapshot: it is stable, so React re-renders only on real changes.
  const stored = useSyncExternalStore(subscribe, readStored, () => null);
  const settings = useMemo(() => parseSettings(stored), [stored]);

  const updateSettings = useCallback(
    (change: Partial<Settings>) => {
      try {
        window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ ...settings, ...change }));
      } catch {
        return; // Storage blocked: keep the current settings.
      }
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [settings],
  );

  return { settings, updateSettings };
}
