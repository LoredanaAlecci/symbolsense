import { z } from "zod";

const geminiEnvSchema = z.object({
  GEMINI_API_KEY: z.string().min(1),
  GEMINI_MODEL: z.string().min(1),
});

interface GeminiConfig {
  apiKey: string;
  model: string;
}

/**
 * Reads the Gemini settings from the server environment. Server-only: the key
 * must never reach the browser. The error names the variables, never their values.
 */
export function getGeminiConfig(env: Record<string, string | undefined> = process.env): GeminiConfig {
  const result = geminiEnvSchema.safeParse(env);
  if (!result.success) {
    throw new Error("Gemini is not configured: set GEMINI_API_KEY and GEMINI_MODEL in .env.local");
  }
  return { apiKey: result.data.GEMINI_API_KEY, model: result.data.GEMINI_MODEL };
}

/** Where answers come from: Gemini (the default) or fixed test answers (AI_MODE=mock). */
type AiMode = "gemini" | "mock";

export function getAiMode(env: Record<string, string | undefined> = process.env): AiMode {
  return env.AI_MODE?.trim().toLowerCase() === "mock" ? "mock" : "gemini";
}
