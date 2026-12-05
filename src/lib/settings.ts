import { z } from "zod";
import { languageSchema } from "./schemas";

export const SETTINGS_STORAGE_KEY = "symbolsense:settings";

// An invalid stored value falls back to English instead of failing.
const settingsSchema = z.object({
  language: languageSchema.catch("en"),
});

export type Settings = z.infer<typeof settingsSchema>;
type Language = Settings["language"];

export const LANGUAGE_LABELS: Record<Language, string> = {
  en: "English",
  nb: "Norsk bokmål",
  es: "Español",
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
