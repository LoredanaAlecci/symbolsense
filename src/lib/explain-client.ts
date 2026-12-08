import { z } from "zod";
import { apiErrorCodeSchema, explainResponseSchema, type ApiErrorCode, type ExplainRequest, type ExplainResponse } from "./schemas";

/** Why a request failed: an API error code, no connection, or anything unexpected. */
export type ExplainFailure = ApiErrorCode | "offline" | "generic";

type ExplainOutcome = { ok: true; response: ExplainResponse } | { ok: false; failure: ExplainFailure };

// The server's error body (SPEC 5.2): only its code is used, so the message follows the user's language.
const errorBodySchema = z.object({ error: apiErrorCodeSchema });

/** Sends the request to POST /api/explain. Never throws: failures come back as a code. */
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
    return { ok: false, failure: "offline" };
  }

  const body: unknown = await response.json().catch(() => null);
  if (response.ok) {
    const parsed = explainResponseSchema.safeParse(body);
    return parsed.success ? { ok: true, response: parsed.data } : { ok: false, failure: "generic" };
  }
  const error = errorBodySchema.safeParse(body);
  return { ok: false, failure: error.success ? error.data.error : "generic" };
}
