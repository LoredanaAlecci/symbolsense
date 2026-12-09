import { ApiError } from "@google/genai";
import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import type * as Gemini from "@/lib/ai/gemini";
import type * as ExampleAnswers from "@/lib/example-answers";
import { MAX_IMAGE_BYTES } from "@/lib/schemas";

vi.mock("@/lib/ai/gemini", async (importOriginal) => ({
  ...(await importOriginal<typeof Gemini>()),
  explainPhoto: vi.fn(),
}));

vi.mock("@/lib/example-answers", () => ({ exampleAnswer: vi.fn() }));

// The route keeps its cache in module state: each test loads a fresh copy.
let POST: (request: Request) => Promise<Response>;
let gemini: typeof Gemini;
let explain: Mock<typeof Gemini.explainPhoto>;
let example: Mock<typeof ExampleAnswers.exampleAnswer>;

beforeEach(async () => {
  vi.resetModules();
  gemini = await import("@/lib/ai/gemini");
  explain = vi.mocked(gemini.explainPhoto);
  example = vi.mocked((await import("@/lib/example-answers")).exampleAnswer);
  ({ POST } = await import("./route"));
});

const image = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
const valid = { mode: "symbol", image, language: "en", question: "meaning" };
const okAnswer = {
  status: "ok",
  mode: "symbol",
  source: "ai",
  formulaLatex: "\\bar{x}",
  context: "Statistics",
  symbol: { latex: "\\bar{x}", name: "x bar", howToRead: '"x bar"', meaning: "The sample mean." },
} as const;

function post(body: unknown, headers: Record<string, string> = {}) {
  return POST(
    new Request("http://localhost/api/explain", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

async function expectError(response: Response, status: number, error: string) {
  expect(response.status).toBe(status);
  const body = await response.json();
  expect(body).toEqual({ error, message: expect.any(String) });
  expect(body.message).not.toMatch(/gemini|stack|undefined/i);
}

describe("POST /api/explain", () => {
  it("returns the explanation", async () => {
    const result = { status: "no_formula", message: "Try getting closer." } as const;
    explain.mockResolvedValue(result);
    const response = await post(valid);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(result);
    expect(explain).toHaveBeenCalledWith(valid);
  });

  it.each([
    ["broken JSON", "{"],
    ["an unknown mode", { ...valid, mode: "poem" }],
    ["an image that is not a data URL", { ...valid, image: "https://example.com/a.jpg" }],
    ["a note over 150 characters", { ...valid, note: "x".repeat(151) }],
    ["an unknown example", { exampleId: "example-9", mode: "symbol", language: "en" }],
  ])("rejects %s with 400", async (_label, body) => {
    await expectError(await post(body), 400, "invalid_request");
    expect(explain).not.toHaveBeenCalled();
  });

  it("rejects an image over 4 MB with 413", async () => {
    const big = `data:image/jpeg;base64,${"A".repeat(Math.ceil((MAX_IMAGE_BYTES + 3) / 3) * 4)}`;
    await expectError(await post({ ...valid, image: big }), 413, "image_too_large");
  });

  it("rejects an oversized body before reading it", async () => {
    await expectError(await post(valid, { "content-length": String(10 * 1024 * 1024) }), 413, "image_too_large");
  });

  it.each([
    ["the AI's per-minute limit is hit", "AiRateLimitError", 429, "rate_limited"],
    ["the AI's daily quota is used up", "AiDailyQuotaError", 429, "quota_exhausted"],
    ["the AI answers nonsense", "AiBadResponseError", 502, "bad_ai_response"],
    ["the AI is overloaded", "AiUnavailableError", 503, "ai_unavailable"],
  ] as const)("answers %s with a friendly error", async (_label, failure, status, error) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    explain.mockRejectedValue(new gemini[failure]("failed"));
    await expectError(await post(valid), status, error);
    vi.restoreAllMocks();
  });

  it("logs which fields a bad AI response broke, without the user's data", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    explain.mockRejectedValue(new gemini.AiBadResponseError("Gemini returned invalid output twice (last: symbol.pitfall: too_small)"));
    await expectError(await post({ ...valid, note: "private note" }), 502, "bad_ai_response");
    expect(log).toHaveBeenCalledWith(expect.any(String), expect.stringContaining("symbol.pitfall: too_small"));
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/base64|private note/);
    log.mockRestore();
  });

  it("hides unexpected errors behind a 500 and logs only their type", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    explain.mockRejectedValue(new TypeError(`leaked ${image}`));
    await expectError(await post({ ...valid, note: "private note" }), 500, "server_error");
    expect(log).toHaveBeenCalledWith(expect.any(String), "TypeError");
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/base64|private note/);
    log.mockRestore();
  });

  it("answers a repeated request from the cache without calling the AI", async () => {
    explain.mockResolvedValue(okAnswer);
    expect(await (await post(valid)).json()).toEqual(okAnswer);
    const again = await post(valid);
    expect(again.status).toBe(200);
    expect(await again.json()).toEqual({ ...okAnswer, source: "cache" });
    expect(explain).toHaveBeenCalledTimes(1);
  });

  it("asks the AI again when any option changes", async () => {
    explain.mockResolvedValue(okAnswer);
    await post(valid);
    await post({ ...valid, language: "es" });
    expect(explain).toHaveBeenCalledTimes(2);
  });

  it("does not cache failures", async () => {
    explain.mockRejectedValueOnce(new gemini.AiBadResponseError("invalid")).mockResolvedValue(okAnswer);
    await expectError(await post(valid), 502, "bad_ai_response");
    expect(await (await post(valid)).json()).toEqual(okAnswer);
    expect(explain).toHaveBeenCalledTimes(2);
  });

  it("limits each IP to 10 AI requests per minute", async () => {
    explain.mockResolvedValue(okAnswer);
    const ip = { "x-forwarded-for": "203.0.113.7" };
    for (let i = 0; i < 10; i++) {
      expect((await post({ ...valid, note: `question ${i}` }, ip)).status).toBe(200);
    }
    const blocked = await post({ ...valid, note: "one more" }, ip);
    await expectError(blocked, 429, "rate_limited");
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(explain).toHaveBeenCalledTimes(10);

    expect((await post({ ...valid, note: "another student" }, { "x-forwarded-for": "198.51.100.2" })).status).toBe(200);
  });

  it("serves cached answers even when the limit is reached", async () => {
    explain.mockResolvedValue(okAnswer);
    const ip = { "x-forwarded-for": "203.0.113.7" };
    for (let i = 0; i < 10; i++) await post({ ...valid, note: `question ${i}` }, ip);
    const cached = await post({ ...valid, note: "question 0" }, ip);
    expect(cached.status).toBe(200);
    expect(await cached.json()).toEqual({ ...okAnswer, source: "cache" });
  });

  it("serves an example from the pre-generated answers without calling the AI", async () => {
    const answer = { ...okAnswer, source: "example" } as const;
    example.mockReturnValue(answer);
    const request = { exampleId: "example-1", mode: "symbol", language: "es" };
    const response = await post({ ...request, question: "why", note: "ignored" });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(answer);
    expect(example).toHaveBeenCalledWith(request);
    expect(explain).not.toHaveBeenCalled();
  });

  it("does not count examples against the limit", async () => {
    example.mockReturnValue({ ...okAnswer, source: "example" });
    explain.mockResolvedValue(okAnswer);
    const ip = { "x-forwarded-for": "203.0.113.7" };
    for (let i = 0; i < 12; i++) await post({ exampleId: "example-2", mode: "full", language: "en" }, ip);
    expect((await post(valid, ip)).status).toBe(200);
  });

  it("answers 500 if the example answers cannot be read", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    example.mockImplementation(() => {
      throw new TypeError("broken file");
    });
    await expectError(await post({ exampleId: "example-1", mode: "full", language: "en" }), 500, "server_error");
    expect(log).toHaveBeenCalledWith(expect.any(String), "TypeError");
    log.mockRestore();
  });

  it("answers with the mock instead of Gemini when AI_MODE is mock", async () => {
    vi.useFakeTimers();
    vi.stubEnv("AI_MODE", "mock");
    try {
      const pending = post({ ...valid, note: "unclear" });
      await vi.advanceTimersByTimeAsync(2000);
      const response = await pending;
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ status: "unclear_mark" });
      expect(explain).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllEnvs();
      vi.useRealTimers();
    }
  });

  it("logs the HTTP status of Gemini errors, not their message", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    explain.mockRejectedValue(new ApiError({ message: "secret request details", status: 500 }));
    await expectError(await post(valid), 500, "server_error");
    expect(log).toHaveBeenCalledWith(expect.any(String), "ApiError 500");
    expect(JSON.stringify(log.mock.calls)).not.toContain("secret request details");
    log.mockRestore();
  });
});
