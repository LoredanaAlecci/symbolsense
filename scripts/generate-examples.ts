/**
 * Generates data/examples.json (SPEC 5.4): one Gemini answer per example,
 * mode and language (18 calls). Spends quota, so it is run by hand:
 *
 *   npm run generate:examples              # fills in the missing answers
 *   npm run generate:examples -- --preview # only draws the marked photos, no AI calls
 *
 * The photos are prepared exactly like in the browser (SPEC 5.1). Answers are
 * saved one by one, so a run stopped by the quota can be resumed for free.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AiBadResponseError, AiRateLimitError, AiUnavailableError, explainPhoto } from "../src/lib/ai/gemini";
import { describeFailure } from "../src/lib/describe-failure";
import { EXAMPLES, partialExamplesFileSchema } from "../src/lib/examples";
import { fitWithin } from "../src/lib/image/fit";
import {
  exampleIdSchema,
  languageSchema,
  modeSchema,
  type ExampleId,
  type ExplainResponse,
} from "../src/lib/schemas";
import { paintStrokes } from "../src/lib/strokes";

const OUTPUT = join("data", "examples.json");
const PREVIEW_DIR = ".example-previews";
// Keeps the run under the free tier's requests-per-minute limit (a 6 s pause hit it after 4 calls).
const PAUSE_MS = 15_000;
const JPEG_QUALITY = 0.85;

type Mode = (typeof modeSchema.options)[number];
type Answer = Extract<ExplainResponse, { status: "ok" }>;

/** The photo as the browser would send it: scaled down, marked in symbol mode, JPEG. */
async function preparePhoto(id: ExampleId, mode: Mode): Promise<Buffer> {
  const example = EXAMPLES[id];
  const image = await loadImage(join("public", example.src));
  const { width, height } = fitWithin(image.width, image.height);
  const canvas = createCanvas(width, height);
  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, width, height);
  if (mode === "symbol") paintStrokes(context, [example.mark]);
  return canvas.toBuffer("image/jpeg", Math.round(JPEG_QUALITY * 100));
}

function readExisting() {
  if (!existsSync(OUTPUT)) return {};
  return partialExamplesFileSchema.parse(JSON.parse(readFileSync(OUTPUT, "utf8")));
}

async function preview() {
  mkdirSync(PREVIEW_DIR, { recursive: true });
  for (const id of exampleIdSchema.options) {
    const file = join(PREVIEW_DIR, `${id}-symbol.jpg`);
    writeFileSync(file, await preparePhoto(id, "symbol"));
    console.log(`Wrote ${file}`);
  }
}

const combinations = exampleIdSchema.options.flatMap((id) =>
  modeSchema.options.flatMap((mode) => languageSchema.options.map((language) => ({ id, mode, language }))),
);

type Combination = (typeof combinations)[number];

// Failed calls still count against the free daily quota (20 per model), so a busy
// model must not burn it: stop after this many overload errors in a row.
const MAX_OVERLOADED_IN_A_ROW = 2;
let overloadedInARow = 0;

function isOverloaded(error: unknown): boolean {
  return error instanceof AiUnavailableError;
}

/** One Gemini call: the answer to save, or why there is none. */
// A manual script that spends real quota, so it has no unit tests: the risk score is only an estimate.
// fallow-ignore-next-line complexity
async function askGemini({ id, mode, language }: Combination): Promise<Answer | string> {
  const image = `data:image/jpeg;base64,${(await preparePhoto(id, mode)).toString("base64")}`;
  try {
    const response = await explainPhoto(
      mode === "symbol" ? { mode, image, language, question: "meaning" } : { mode, image, language },
    );
    overloadedInARow = 0;
    return response.status === "ok" ? response : `the AI answered "${response.status}"`;
  } catch (error) {
    // No quota left: the next calls would fail too.
    if (error instanceof AiRateLimitError) throw new Error("Gemini quota reached: run again later.");
    overloadedInARow = isOverloaded(error) ? overloadedInARow + 1 : 0;
    if (overloadedInARow >= MAX_OVERLOADED_IN_A_ROW) {
      throw new Error("Gemini is overloaded right now (and failed calls use quota): run again later.");
    }
    // An invalid answer says which fields broke the schema (never their content).
    return `failed (${error instanceof AiBadResponseError ? error.message : describeFailure(error)})`;
  }
}

/** Adds one answer and writes the file at once, so a stopped run keeps it. */
function save(data: ReturnType<typeof readExisting>, { id, mode, language }: Combination, answer: Answer) {
  ((data[id] ??= {})[mode] ??= {})[language] = { ...answer, source: "example" };
  mkdirSync("data", { recursive: true });
  writeFileSync(OUTPUT, `${JSON.stringify(data, null, 2)}\n`);
}

// Same as askGemini: run by hand, checked by the test on data/examples.json.
// fallow-ignore-next-line complexity
async function generate() {
  process.loadEnvFile(".env.local");
  const data = readExisting();
  let missing = 0;

  for (const combination of combinations) {
    const { id, mode, language } = combination;
    const label = `${id} / ${mode} / ${language}`;
    if (data[id]?.[mode]?.[language]) {
      console.log(`${label}: already generated`);
      continue;
    }
    const answer = await askGemini(combination);
    if (typeof answer === "string") {
      missing++;
      console.warn(`${label}: not saved, ${answer}`);
    } else {
      save(data, combination, answer);
      console.log(`${label}: saved`);
    }
    await sleep(PAUSE_MS);
  }
  if (missing > 0) {
    console.warn(`${missing} answer(s) missing: run again to retry only those.`);
    process.exitCode = 1;
  }
}

(process.argv.includes("--preview") ? preview() : generate()).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
