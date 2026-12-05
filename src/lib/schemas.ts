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
const modeSchema = z.enum(["symbol", "full"]);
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

const exampleRequestSchema = z.object({
  ...preferences,
  mode: modeSchema,
  exampleId: z.enum(["example-1", "example-2", "example-3"]),
});

export const explainRequestSchema = z.union([
  exampleRequestSchema,
  symbolPhotoRequestSchema,
  fullPhotoRequestSchema,
]);

export type ExplainRequest = z.infer<typeof explainRequestSchema>;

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
  source: z.enum(["ai", "cache", "example"]),
};

const symbolResultSchema = z.object({
  ...okFields,
  mode: z.literal("symbol"),
  symbol: symbolExplanationSchema.extend({ answer: z.string().min(1).optional() }),
});

const fullResultSchema = z.object({
  ...okFields,
  mode: z.literal("full"),
  summary: z.string().min(1),
  symbols: z.array(symbolExplanationSchema).min(1),
  otherFormulasDetected: z.boolean(),
});

const notExplainedSchema = z.object({
  status: z.enum(["no_formula", "unclear_mark"]),
  message: z.string().min(1),
});

export const explainResponseSchema = z.discriminatedUnion("status", [
  z.discriminatedUnion("mode", [symbolResultSchema, fullResultSchema]),
  notExplainedSchema,
]);

