"use client";

import { languageSchema, levelSchema } from "@/lib/schemas";
import { LANGUAGE_LABELS, LEVEL_LABELS } from "@/lib/settings";
import { useSettings } from "./use-settings";

/** Discreet settings for the explanations: language and level. */
export function SettingsMenu() {
  const { settings, updateSettings } = useSettings();

  return (
    <details className="group w-full text-sm">
      <summary className="focus-ring mx-auto flex w-fit cursor-pointer list-none items-center gap-2 rounded-full px-4 py-2 text-muted [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true">⚙</span>
        <span>
          <span className="sr-only">Explanation settings: </span>
          {LANGUAGE_LABELS[settings.language]} · {LEVEL_LABELS[settings.level]}
        </span>
      </summary>

      <div className="mt-3 flex flex-col gap-4 rounded-2xl border border-border p-4">
        <label className="flex flex-col gap-2">
          <span className="font-medium">Explanation language</span>
          <select
            value={settings.language}
            onChange={(event) => updateSettings({ language: languageSchema.parse(event.target.value) })}
            className="focus-ring h-12 rounded-xl border border-border bg-background px-3 text-base"
          >
            {languageSchema.options.map((language) => (
              <option key={language} value={language}>
                {LANGUAGE_LABELS[language]}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-medium">Level</legend>
          <div className="grid grid-cols-2 gap-2">
            {levelSchema.options.map((level) => (
              <label
                key={level}
                className="focus-ring flex h-12 cursor-pointer items-center justify-center rounded-xl border border-border has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground"
              >
                <input
                  type="radio"
                  name="level"
                  value={level}
                  checked={settings.level === level}
                  onChange={() => updateSettings({ level })}
                  className="sr-only"
                />
                {LEVEL_LABELS[level]}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </details>
  );
}
