import { ApiError } from "@google/genai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AiBadResponseError, AiRateLimitError, explainPhoto } from "@/lib/ai/gemini";
import { MAX_IMAGE_BYTES } from "@/lib/schemas";
import { POST } from "./route";

vi.mock("@/lib/ai/gemini", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/ai/gemini")>()),
  explainPhoto: vi.fn(),
}));

const explain = vi.mocked(explainPhoto);
const image = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
const valid = { mode: "symbol", image, language: "en", question: "meaning" };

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

beforeEach(() => {
  explain.mockReset();
});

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
    ["an example request (not available yet)", { exampleId: "example-1", mode: "symbol", language: "en" }],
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
    ["the AI quota is used up", new AiRateLimitError("quota"), 429, "rate_limited"],
    ["the AI answers nonsense", new AiBadResponseError("invalid"), 502, "bad_ai_response"],
  ])("answers %s with a friendly error", async (_label, failure, status, error) => {
    explain.mockRejectedValue(failure);
    await expectError(await post(valid), status, error);
  });

  it("hides unexpected errors behind a 500 and logs only their type", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    explain.mockRejectedValue(new TypeError(`leaked ${image}`));
    await expectError(await post({ ...valid, note: "private note" }), 500, "server_error");
    expect(log).toHaveBeenCalledWith(expect.any(String), "TypeError");
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/base64|private note/);
    log.mockRestore();
  });

  it("logs the HTTP status of Gemini errors, not their message", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    explain.mockRejectedValue(new ApiError({ message: "secret request details", status: 503 }));
    await expectError(await post(valid), 500, "server_error");
    expect(log).toHaveBeenCalledWith(expect.any(String), "ApiError 503");
    expect(JSON.stringify(log.mock.calls)).not.toContain("secret request details");
    log.mockRestore();
  });
});
