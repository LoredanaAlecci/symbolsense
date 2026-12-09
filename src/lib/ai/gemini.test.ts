import { ApiError } from "@google/genai";
import { describe, expect, it, vi } from "vitest";
import {
  AiBadResponseError,
  AiDailyQuotaError,
  AiRateLimitError,
  AiUnavailableError,
  explainPhoto,
  type GenerateJson,
} from "./gemini";

const image = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
const symbolRequest = { mode: "symbol", image, language: "en", question: "meaning" } as const;
const fullRequest = { mode: "full", image, language: "en" } as const;

const symbolAnswer = {
  status: "ok",
  formulaLatex: "\\bar{x} = \\frac{1}{n}\\sum x_i",
  context: "Statistics — sample mean",
  symbol: { latex: "\\bar{x}", name: "x bar", howToRead: '"x bar"', meaning: "The sample mean." },
};

const fullAnswer = {
  status: "ok",
  formulaLatex: "\\bar{x}",
  context: "Statistics",
  summary: "The sample mean.",
  symbols: [symbolAnswer.symbol],
  otherFormulasDetected: false,
};

function answers(...texts: (string | undefined)[]) {
  const generate = vi.fn<GenerateJson>();
  for (const text of texts) generate.mockResolvedValueOnce(text);
  return generate;
}

describe("explainPhoto", () => {
  it("sends the photo, prompt and schema, and adds mode and source", async () => {
    const generate = answers(JSON.stringify(symbolAnswer));
    await expect(explainPhoto(symbolRequest, generate)).resolves.toEqual({
      ...symbolAnswer,
      mode: "symbol",
      source: "ai",
    });
    const input = generate.mock.calls[0]![0];
    expect(input.image).toEqual({ mimeType: "image/jpeg", data: "/9j/4AAQSkZJRg==" });
    expect(input.prompt).toContain("circled in red");
    expect(input.responseJsonSchema).toHaveProperty("anyOf");
    expect(input.responseJsonSchema).not.toHaveProperty("$schema");
  });

  it("explains the whole formula in full mode", async () => {
    const result = await explainPhoto(fullRequest, answers(JSON.stringify(fullAnswer)));
    expect(result).toEqual({ ...fullAnswer, mode: "full", source: "ai" });
  });

  it("passes no_formula and unclear_mark through without mode or source", async () => {
    const notExplained = { status: "unclear_mark", message: "Circle it again, a bit wider." };
    await expect(explainPhoto(symbolRequest, answers(JSON.stringify(notExplained)))).resolves.toEqual(notExplained);
  });

  it("accepts a complete answer that leaves out the status", async () => {
    const withoutStatus: Partial<typeof fullAnswer> = { ...fullAnswer };
    delete withoutStatus.status;
    const generate = answers(JSON.stringify(withoutStatus));
    await expect(explainPhoto(fullRequest, generate)).resolves.toEqual({ ...fullAnswer, mode: "full", source: "ai" });
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("treats an empty pitfall or answer as left out", async () => {
    const symbol = { ...symbolAnswer.symbol, pitfall: "", answer: " " };
    const result = await explainPhoto(symbolRequest, answers(JSON.stringify({ ...symbolAnswer, symbol })));
    expect(result).toMatchObject({ status: "ok", symbol: { latex: "\\bar{x}" } });
    expect(result).not.toHaveProperty("symbol.pitfall");
    expect(result).not.toHaveProperty("symbol.answer");

    const symbols = [{ ...symbolAnswer.symbol, pitfall: "" }];
    await expect(explainPhoto(fullRequest, answers(JSON.stringify({ ...fullAnswer, symbols })))).resolves.toMatchObject({
      status: "ok",
    });
  });

  it("still rejects an answer without a status that is not complete", async () => {
    const generate = answers(JSON.stringify({ message: "?" }), JSON.stringify({ summary: "?" }));
    await expect(explainPhoto(fullRequest, generate)).rejects.toBeInstanceOf(AiBadResponseError);
  });

  it("retries once when the answer does not match the schema", async () => {
    const generate = answers("not json", JSON.stringify(symbolAnswer));
    await expect(explainPhoto(symbolRequest, generate)).resolves.toMatchObject({ status: "ok" });
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it("gives up after two invalid answers", async () => {
    const generate = answers(JSON.stringify({ status: "ok" }), undefined);
    await expect(explainPhoto(symbolRequest, generate)).rejects.toBeInstanceOf(AiBadResponseError);
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it("says which fields broke the schema, without their content", async () => {
    const secret = "the student's private words";
    const broken = { ...fullAnswer, symbols: [{ ...symbolAnswer.symbol, name: "" }], summary: secret, context: 7 };
    const generate = answers(JSON.stringify(broken), JSON.stringify(broken));
    const error = await explainPhoto(fullRequest, generate).catch((failure: unknown) => failure);
    expect(error).toBeInstanceOf(AiBadResponseError);
    expect((error as Error).message).toContain("symbols.0.name: too_small");
    expect((error as Error).message).toContain("context: invalid_type");
    expect((error as Error).message).not.toContain(secret);
  });

  it.each([
    ["empty", undefined, "empty response"],
    ["not JSON", "{", "not JSON"],
  ])("explains an answer that is %s", async (_label, text, problem) => {
    const error = await explainPhoto(symbolRequest, answers(text, text)).catch((failure: unknown) => failure);
    expect((error as Error).message).toContain(problem);
  });

  it("turns Gemini's 429 into a rate-limit error without retrying", async () => {
    const generate = vi.fn<GenerateJson>().mockRejectedValue(new ApiError({ message: "quota", status: 429 }));
    const error = await explainPhoto(symbolRequest, generate).catch((failure: unknown) => failure);
    expect(error).toBeInstanceOf(AiRateLimitError);
    expect(error).not.toBeInstanceOf(AiDailyQuotaError);
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("tells the daily quota apart from the per-minute limit", async () => {
    const message = '{"error":{"details":[{"quotaId":"GenerateRequestsPerDayPerProjectPerModel-FreeTier"}]}}';
    const generate = vi.fn<GenerateJson>().mockRejectedValue(new ApiError({ message, status: 429 }));
    await expect(explainPhoto(symbolRequest, generate)).rejects.toBeInstanceOf(AiDailyQuotaError);
  });

  it.each([503, 504])("turns Gemini's %i into an unavailable error without retrying", async (status) => {
    const generate = vi.fn<GenerateJson>().mockRejectedValue(new ApiError({ message: "busy", status }));
    await expect(explainPhoto(symbolRequest, generate)).rejects.toBeInstanceOf(AiUnavailableError);
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("turns a request that ran out of time into an unavailable error", async () => {
    const timeout = new DOMException("This operation was aborted", "AbortError");
    const generate = vi.fn<GenerateJson>().mockRejectedValue(timeout);
    await expect(explainPhoto(symbolRequest, generate)).rejects.toBeInstanceOf(AiUnavailableError);
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("lets other failures through", async () => {
    const failure = new ApiError({ message: "internal", status: 500 });
    await expect(explainPhoto(symbolRequest, vi.fn<GenerateJson>().mockRejectedValue(failure))).rejects.toBe(failure);
  });
});
