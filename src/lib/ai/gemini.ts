import { ApiError, GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import { getGeminiConfig } from "../env";
import {
  aiFullOutputSchema,
  aiSymbolOutputSchema,
  type ExplainResponse,
  type PhotoRequest,
} from "../schemas";
import { buildPrompt, SYSTEM_INSTRUCTION } from "./prompt";

/** Gemini's quota is used up (HTTP 429). */
export class AiRateLimitError extends Error {
  override name = "AiRateLimitError";
}

/** Gemini is overloaded (HTTP 503) or ran out of time (HTTP 504): usually brief. */
export class AiUnavailableError extends Error {
  override name = "AiUnavailableError";
}

/** Gemini answered twice with something that does not match the schema. */
export class AiBadResponseError extends Error {
  override name = "AiBadResponseError";
}

/** One call to the model: photo + prompt in, raw JSON text out. */
export type GenerateJson = (input: {
  image: { mimeType: string; data: string };
  prompt: string;
  responseJsonSchema: unknown;
}) => Promise<string | undefined>;

// The SDK also sends this to Gemini as its deadline (X-Server-Timeout): too short and
// Gemini answers 504 before finishing.
const TIMEOUT_MS = 60_000;
let client: GoogleGenAI | null = null;

const generateWithGemini: GenerateJson = async ({ image, prompt, responseJsonSchema }) => {
  const { apiKey, model } = getGeminiConfig();
  client ??= new GoogleGenAI({ apiKey, httpOptions: { timeout: TIMEOUT_MS } });
  const response = await client.models.generateContent({
    model,
    contents: [{ role: "user", parts: [{ inlineData: image }, { text: prompt }] }],
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseJsonSchema,
      // Reading and explaining notation needs little reasoning; low thinking answers much faster.
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });
  return response.text;
};

function splitDataUrl(dataUrl: string): { mimeType: string; data: string } {
  const comma = dataUrl.indexOf(",");
  // The request schema guarantees "data:<type>;base64,<data>".
  return { mimeType: dataUrl.slice("data:".length, dataUrl.indexOf(";")), data: dataUrl.slice(comma + 1) };
}

function toResponseSchema(schema: z.ZodType): unknown {
  // "$schema" only names the JSON Schema dialect; Gemini does not need it.
  const jsonSchema: Record<string, unknown> = z.toJSONSchema(schema, { io: "input" });
  delete jsonSchema.$schema;
  return jsonSchema;
}

function parseOutput<T>(schema: z.ZodType<T>, text: string | undefined): T | null {
  if (!text) return null;
  try {
    const result = schema.safeParse(JSON.parse(text));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

/** Asks once and retries once if the answer does not match the schema (SPEC 5.3). */
async function askValidated<T>(schema: z.ZodType<T>, request: PhotoRequest, generate: GenerateJson): Promise<T> {
  const input = {
    image: splitDataUrl(request.image),
    prompt: buildPrompt(request),
    responseJsonSchema: toResponseSchema(schema),
  };
  for (let attempt = 0; attempt < 2; attempt++) {
    let text: string | undefined;
    try {
      text = await generate(input);
    } catch (error) {
      if (error instanceof ApiError && error.status === 429) throw new AiRateLimitError("Gemini quota reached");
      // No retry: a busy model would most likely fail again, and failed calls still use quota.
      if (error instanceof ApiError && (error.status === 503 || error.status === 504)) {
        throw new AiUnavailableError(`Gemini unavailable (HTTP ${error.status})`);
      }
      throw error;
    }
    const output = parseOutput(schema, text);
    if (output) return output;
  }
  throw new AiBadResponseError("Gemini returned invalid output twice");
}

/** Explains a photo with Gemini and shapes the answer as the API response. */
export async function explainPhoto(
  request: PhotoRequest,
  generate: GenerateJson = generateWithGemini,
): Promise<ExplainResponse> {
  if (request.mode === "symbol") {
    const output = await askValidated(aiSymbolOutputSchema, request, generate);
    return output.status === "ok" ? { ...output, mode: "symbol", source: "ai" } : output;
  }
  const output = await askValidated(aiFullOutputSchema, request, generate);
  return output.status === "ok" ? { ...output, mode: "full", source: "ai" } : output;
}
