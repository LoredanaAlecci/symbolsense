import { describe, expect, it, vi } from "vitest";
import { requestExplanation } from "./explain-client";

const request = { mode: "full", image: "data:image/jpeg;base64,AAAA", language: "en" } as const;
const answer = { status: "no_formula", message: "Try getting closer." };

function replyWith(body: unknown, status = 200) {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  return vi.fn<typeof fetch>().mockResolvedValue(new Response(text, { status }));
}

describe("requestExplanation", () => {
  it("posts the request as JSON to the API", async () => {
    const fetchFn = replyWith(answer);
    await requestExplanation(request, fetchFn);
    expect(fetchFn).toHaveBeenCalledWith("/api/explain", expect.objectContaining({ method: "POST" }));
    expect(JSON.parse(fetchFn.mock.calls[0][1]?.body as string)).toEqual(request);
  });

  it("returns a valid answer", async () => {
    expect(await requestExplanation(request, replyWith(answer))).toEqual({ ok: true, response: answer });
  });

  it("shows the server's friendly message on an API error", async () => {
    const body = { error: "rate_limited", message: "Too many requests right now." };
    expect(await requestExplanation(request, replyWith(body, 429))).toEqual({
      ok: false,
      message: "Too many requests right now.",
    });
  });

  it.each([
    ["an answer that does not match the schema", { status: "ok" }, 200],
    ["a body that is not JSON", "<html>Bad gateway</html>", 502],
    ["an error without a message", { error: "server_error" }, 500],
  ])("falls back to a generic message for %s", async (_label, body, status) => {
    const outcome = await requestExplanation(request, replyWith(body, status));
    expect(outcome).toEqual({ ok: false, message: expect.stringMatching(/went wrong/) });
  });

  it("says the user seems offline when the request cannot be sent", async () => {
    const fetchFn = vi.fn<typeof fetch>().mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await requestExplanation(request, fetchFn)).toEqual({ ok: false, message: expect.stringMatching(/offline/) });
  });
});
