/** The error bodies of POST /api/explain (SPEC 5.2): a stable code and a friendly message. */
type ApiErrorCode =
  | "invalid_request"
  | "image_too_large"
  | "rate_limited"
  | "bad_ai_response"
  | "ai_unavailable"
  | "server_error";

const API_ERRORS: Record<ApiErrorCode, { status: number; message: string }> = {
  invalid_request: { status: 400, message: "Something went wrong with that photo. Please try again." },
  image_too_large: { status: 413, message: "That photo is too large. Try a smaller one." },
  rate_limited: {
    status: 429,
    message: "Too many requests right now — try again in a minute, or try an example.",
  },
  bad_ai_response: { status: 502, message: "We couldn't read the formula this time. Please try again." },
  ai_unavailable: {
    status: 503,
    message: "The AI is very busy right now. Please try again in a minute, or try an example.",
  },
  server_error: { status: 500, message: "Something went wrong on our side. Please try again." },
};

export function apiError(code: ApiErrorCode, headers?: HeadersInit): Response {
  const { status, message } = API_ERRORS[code];
  return Response.json({ error: code, message }, { status, headers });
}
