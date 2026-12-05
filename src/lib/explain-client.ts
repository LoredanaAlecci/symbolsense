import { z } from "zod";
import { explainResponseSchema, type ExplainRequest, type ExplainResponse } from "./schemas";

type ExplainOutcome = { ok: true; response: ExplainResponse } | { ok: false; message: string };

const OFFLINE_MESSAGE = "You seem to be offline. Check your connection and try again.";
const GENERIC_MESSAGE = "Something went wrong. Please try again.";

// The server's error body (SPEC 5.2): its message is already written for the user.
const errorBodySchema = z.object({ error: z.string(), message: z.string().min(1) });

/** Sends the request to POST /api/explain. Never throws: failures come back as a friendly message. */
export async function requestExplanation(
  request: ExplainRequest,
  fetchFn: typeof fetch = fetch,
): Promise<ExplainOutcome> {
  let response: Response;
  try {
    response = await fetchFn("/api/explain", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request),
    });
  } catch {
    return { ok: false, message: OFFLINE_MESSAGE };
  }

  const body: unknown = await response.json().catch(() => null);
  if (response.ok) {
    const parsed = explainResponseSchema.safeParse(body);
    return parsed.success ? { ok: true, response: parsed.data } : { ok: false, message: GENERIC_MESSAGE };
  }
  const error = errorBodySchema.safeParse(body);
  return { ok: false, message: error.success ? error.data.message : GENERIC_MESSAGE };
}
