import { createHash } from "node:crypto";
import type { ExplainResponse, PhotoRequest } from "./schemas";

/**
 * Cache key (SPEC 5.4): SHA-256 of the image plus every option that changes the
 * answer. Only this hash is kept, never the photo itself.
 */
export function cacheKey(request: PhotoRequest): string {
  const options =
    request.mode === "symbol"
      ? [request.mode, request.language, request.question, request.note ?? null]
      : [request.mode, request.language, null, null];
  return createHash("sha256").update(JSON.stringify(options)).update(request.image).digest("hex");
}

/** Answers kept in server memory, dropping the least recently used one when full. */
export function createResponseCache(maxEntries: number) {
  // A Map keeps insertion order: the first key is the least recently used.
  const entries = new Map<string, ExplainResponse>();

  return {
    get(key: string): ExplainResponse | undefined {
      const response = entries.get(key);
      if (response) {
        entries.delete(key);
        entries.set(key, response);
      }
      return response;
    },
    set(key: string, response: ExplainResponse): void {
      entries.delete(key);
      entries.set(key, response);
      if (entries.size > maxEntries) {
        const oldest = entries.keys().next().value;
        if (oldest !== undefined) entries.delete(oldest);
      }
    },
  };
}
