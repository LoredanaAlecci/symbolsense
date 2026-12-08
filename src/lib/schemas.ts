import { z } from "zod";

/** Largest image the API accepts, measured after base64 decoding. */
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export const NOTE_MAX_LENGTH = 150;

const IMAGE_DATA_URL = /^data:image\/(?:jpeg|png);base64,([A-Za-z0-9+/]+={0,2})$/;

/**
 * Size in bytes of the data a base64 data URL encodes, computed from its
 * length so the payload never has to be decoded just to be measured.
 */
export function decodedByteLength(dataUrl: string): number {
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return (base64.length / 4) * 3 - padding;
}

const imageSchema = z
  .string()
  .refine(
    (value) => {
      const base64 = IMAGE_DATA_URL.exec(value)?.[1];
      return base64 !== undefined && base64.length % 4 === 0;
    },
    { message: "Image must be a base64 JPEG or PNG data URL" },
  );

export const languageSchema = z.enum(["en", "nb", "es"]);
export const modeSchema = z.enum(["symbol", "full"]);
export const questionSchema = z.enum(["meaning", "reading", "why"]);

const preferences = { language: languageSchema };

const symbolPhotoRequestSchema = z.object({
  ...preferences,
  mode: z.literal("symbol"),
  image: imageSchema,
  question: questionSchema.default("meaning"),
  note: z
    .string()
    .trim()
    .max(NOTE_MAX_LENGTH)
    .transform((note) => note || undefined)
    .optional(),
});

// Question and note only make sense for one symbol: unknown keys are stripped.
const fullPhotoRequestSchema = z.object({
  ...preferences,
  mode: z.literal("full"),
  image: imageSchema,
});

export const exampleIdSchema = z.enum(["example-1", "example-2", "example-3"]);

const exampleRequestSchema = z.object({
  ...preferences,
  mode: modeSchema,
  exampleId: exampleIdSchema,
});

export const explainRequestSchema = z.union([
  exampleRequestSchema,
  symbolPhotoRequestSchema,
  fullPhotoRequestSchema,
]);

export type ExplainRequest = z.infer<typeof explainRequestSchema>;
export type PhotoRequest = Exclude<ExplainRequest, { exampleId: string }>;
export type Language = z.infer<typeof languageSchema>;
export type ExampleId = z.infer<typeof exampleIdSchema>;

const symbolExplanationSchema = z.object({
  latex: z.string().min(1),
  name: z.string().min(1),
  howToRead: z.string().min(1),
  meaning: z.string().min(1),
  pitfall: z.string().min(1).optional(),
});

const okFields = {
  status: z.literal("ok"),
  formulaLatex: z.string().min(1),
  context: z.string().min(1),
};

// What the AI returns. The server adds `mode` and `source` to build the API response.
const symbolAnswerSchema = z.object({
  ...okFields,
  symbol: symbolExplanationSchema.extend({ answer: z.string().min(1).optional() }),
});

const fullAnswerSchema = z.object({
  ...okFields,
  summary: z.string().min(1),
  symbols: z.array(symbolExplanationSchema).min(1),
  otherFormulasDetected: z.boolean(),
});

const notExplainedSchema = z.object({
  status: z.enum(["no_formula", "unclear_mark"]),
  message: z.string().min(1),
});

// Plain unions (JSON Schema anyOf), which Gemini's structured output understands.
export const aiSymbolOutputSchema = z.union([symbolAnswerSchema, notExplainedSchema]);
export const aiFullOutputSchema = z.union([fullAnswerSchema, notExplainedSchema]);

const resultFields = { source: z.enum(["ai", "cache", "example"]) };

export const explainResponseSchema = z.discriminatedUnion("status", [
  z.discriminatedUnion("mode", [
    symbolAnswerSchema.extend({ ...resultFields, mode: z.literal("symbol") }),
    fullAnswerSchema.extend({ ...resultFields, mode: z.literal("full") }),
  ]),
  notExplainedSchema,
]);

export type ExplainResponse = z.infer<typeof explainResponseSchema>;

/** The stable codes of the API's error bodies (SPEC 5.2): the interface shows its own text for each. */
export const apiErrorCodeSchema = z.enum([
  "invalid_request",
  "image_too_large",
  "rate_limited",
  "quota_exhausted",
  "bad_ai_response",
  "ai_unavailable",
  "server_error",
]);

export type ApiErrorCode = z.infer<typeof apiErrorCodeSchema>;

