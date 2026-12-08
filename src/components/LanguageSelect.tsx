"use client";

import { languageSchema } from "@/lib/schemas";
import { LANGUAGE_LABELS } from "@/lib/settings";
import { useSettings } from "./use-settings";
import { useMessages } from "./use-messages";

/** A discreet choice of language, for the interface and the explanations alike. */
export function LanguageSelect() {
  const { settings, updateSettings } = useSettings();
  const t = useMessages().home;

  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      {t.language}
      <select
        value={settings.language}
        onChange={(event) => updateSettings({ language: languageSchema.parse(event.target.value) })}
        className="focus-ring h-10 cursor-pointer rounded-full border border-border bg-background px-3 text-sm font-medium text-foreground"
      >
        {languageSchema.options.map((language) => (
          <option key={language} value={language}>
            {LANGUAGE_LABELS[language]}
          </option>
        ))}
      </select>
    </label>
  );
}
