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

/** The 429 is the daily quota: waiting a minute will not help, only tomorrow will. */
export class AiDailyQuotaError extends AiRateLimitError {
  override name = "AiDailyQuotaError";
}

// Gemini names the quota it hit, for example "GenerateRequestsPerDayPerProjectPerModel-FreeTier".
function quotaError(error: ApiError): AiRateLimitError {
  return /PerDay/i.test(error.message)
    ? new AiDailyQuotaError("Gemini daily quota reached")
    : new AiRateLimitError("Gemini quota reached");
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

type ParsedOutput<T> = { ok: true; data: T } | { ok: false; problem: string };

// Where the output broke the schema ("symbols.2.pitfall: too_small"), never the content.
function describeIssues(issues: readonly z.core.$ZodIssue[], prefix: PropertyKey[] = []): string[] {
  return issues.flatMap((issue) => {
    const path = [...prefix, ...issue.path];
    if (issue.code === "invalid_union") {
      return issue.errors.flatMap((branch) => describeIssues(branch, path));
    }
    return [`${path.map(String).join(".") || "(root)"}: ${issue.code}`];
  });
}

// Gemini sometimes leaves out "status" on an otherwise complete answer; only a
// "no_formula" or "unclear_mark" answer carries a "message".
function withStatus(json: unknown): unknown {
  if (typeof json !== "object" || json === null || Array.isArray(json)) return json;
  return "status" in json || "message" in json ? json : { ...json, status: "ok" };
}

// The optional fields: Gemini may send them empty ("") instead of leaving them out.
const OPTIONAL_TEXT = new Set(["pitfall", "answer"]);

function withoutEmptyOptionals(json: unknown): unknown {
  if (Array.isArray(json)) return json.map(withoutEmptyOptionals);
  if (typeof json !== "object" || json === null) return json;
  return Object.fromEntries(
    Object.entries(json)
      .filter(([key, value]) => !(OPTIONAL_TEXT.has(key) && typeof value === "string" && value.trim() === ""))
      .map(([key, value]) => [key, withoutEmptyOptionals(value)]),
  );
}

function parseOutput<T>(schema: z.ZodType<T>, text: string | undefined): ParsedOutput<T> {
  if (!text) return { ok: false, problem: "empty response" };
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, problem: "not JSON" };
  }
  const result = schema.safeParse(withStatus(withoutEmptyOptionals(json)));
  return result.success
    ? { ok: true, data: result.data }
    : { ok: false, problem: describeIssues(result.error.issues).join(", ") };
}

/** A failed call as one of the errors above, or unchanged if it is unexpected. */
function asAiError(error: unknown): unknown {
  if (error instanceof ApiError && error.status === 429) return quotaError(error);
  if (error instanceof ApiError && (error.status === 503 || error.status === 504)) {
    return new AiUnavailableError(`Gemini unavailable (HTTP ${error.status})`);
  }
  // The SDK gave up waiting (TIMEOUT_MS): the same as Gemini's own 504.
  if (error instanceof Error && error.name === "AbortError") {
    return new AiUnavailableError("Gemini did not answer in time");
  }
  return error;
}

/** Asks once and retries once if the answer does not match the schema (SPEC 5.3). */
async function askValidated<T>(schema: z.ZodType<T>, request: PhotoRequest, generate: GenerateJson): Promise<T> {
  const input = {
    image: splitDataUrl(request.image),
    prompt: buildPrompt(request),
    responseJsonSchema: toResponseSchema(schema),
  };
  let problem = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    let text: string | undefined;
    try {
      text = await generate(input);
    } catch (error) {
      // No retry: a busy model would most likely fail again, and failed calls still use quota.
      throw asAiError(error);
    }
    const output = parseOutput(schema, text);
    if (output.ok) return output.data;
    problem = output.problem;
  }
  throw new AiBadResponseError(`Gemini returned invalid output twice (last: ${problem})`);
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
