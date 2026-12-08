"use client";

import { MESSAGES, type Messages } from "@/lib/messages";
import { useSettings } from "./use-settings";

/** The interface's text in the language the user chose. */
export function useMessages(): Messages {
  return MESSAGES[useSettings().settings.language];
}
