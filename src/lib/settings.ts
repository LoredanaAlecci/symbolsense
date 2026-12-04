import { z } from "zod";
import { languageSchema, levelSchema } from "./schemas";

export const SETTINGS_STORAGE_KEY = "symbolsense:settings";

// Each field falls back on its own, so one bad value never resets the other.
const settingsSchema = z.object({
  language: languageSchema.catch("en"),
  level: levelSchema.catch("beginner"),
});

export type Settings = z.infer<typeof settingsSchema>;
type Language = Settings["language"];
type Level = Settings["level"];

export const LANGUAGE_LABELS: Record<Language, string> = {
  en: "English",
  nb: "Norsk bokmål",
  es: "Español",
};

export const LEVEL_LABELS: Record<Level, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
};

/** Reads stored settings, falling back to defaults for anything missing or invalid. */
export function parseSettings(stored: string | null): Settings {
  let value: unknown = {};
  try {
    value = stored ? JSON.parse(stored) : {};
  } catch {
    // Corrupt JSON: use the defaults.
  }
  const result = settingsSchema.safeParse(value);
  return result.success ? result.data : settingsSchema.parse({});
}
