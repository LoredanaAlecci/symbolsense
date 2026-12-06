import { AiBadResponseError, AiRateLimitError, AiUnavailableError, explainPhoto } from "@/lib/ai/gemini";
import { apiError } from "@/lib/api-errors";
import { cacheKey, createResponseCache } from "@/lib/cache";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import { decodedByteLength, explainRequestSchema, type ExplainResponse, MAX_IMAGE_BYTES } from "@/lib/schemas";

// Base64 grows data by 4/3; the rest of the JSON is tiny. Checked before reading the body.
const MAX_BODY_BYTES = Math.ceil((MAX_IMAGE_BYTES * 4) / 3) + 16 * 1024;

// Both live in this server's memory: lost on restart, not shared between instances.
const cache = createResponseCache(100);
const checkRateLimit = createRateLimiter({ limit: 10, windowMs: 60_000 });

function fromCache(response: ExplainResponse): ExplainResponse {
  return response.status === "ok" ? { ...response, source: "cache" } : response;
}

// The error's type and HTTP status (Gemini's ApiError has one), never its message:
// messages can echo parts of the request.
function describeFailure(error: unknown): string {
  if (!(error instanceof Error)) return typeof error;
  return "status" in error && typeof error.status === "number" ? `${error.name} ${error.status}` : error.name;
}

/**
 * POST /api/explain (SPEC 5.2). The photo is only held in memory for this
 * request: it is never written to disk or logged.
 */
export async function POST(request: Request): Promise<Response> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return apiError("image_too_large");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("invalid_request");
  }

  const parsed = explainRequestSchema.safeParse(body);
  if (!parsed.success) return apiError("invalid_request");
  const explainRequest = parsed.data;

  // Pre-generated examples arrive in a later step (SPEC 5.4).
  if ("exampleId" in explainRequest) return apiError("invalid_request");
  if (decodedByteLength(explainRequest.image) > MAX_IMAGE_BYTES) return apiError("image_too_large");

  const key = cacheKey(explainRequest);
  const cached = cache.get(key);
  if (cached) return Response.json(fromCache(cached));

  // Only requests that reach Gemini count: the limit protects its quota.
  const limit = checkRateLimit(clientIp(request.headers));
  if (!limit.allowed) return apiError("rate_limited", { "Retry-After": String(limit.retryAfterSeconds) });

  try {
    const response = await explainPhoto(explainRequest);
    cache.set(key, response);
    return Response.json(response);
  } catch (error) {
    if (error instanceof AiRateLimitError) return apiError("rate_limited");
    if (error instanceof AiUnavailableError) return apiError("ai_unavailable");
    if (error instanceof AiBadResponseError) return apiError("bad_ai_response");
    // Never the photo, the note or the key.
    console.error("POST /api/explain failed:", describeFailure(error));
    return apiError("server_error");
  }
}
