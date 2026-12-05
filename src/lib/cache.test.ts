import { describe, expect, it } from "vitest";
import { cacheKey, createResponseCache } from "./cache";
import type { ExplainResponse, PhotoRequest } from "./schemas";

const image = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
const symbol: PhotoRequest = { mode: "symbol", image, language: "en", question: "meaning" };
const answer = (message: string): ExplainResponse => ({ status: "no_formula", message });

describe("cacheKey", () => {
  it("is a SHA-256 hex digest that does not contain the image", () => {
    const key = cacheKey(symbol);
    expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(key).not.toContain("base64");
  });

  it("is the same for the same request", () => {
    expect(cacheKey({ ...symbol })).toBe(cacheKey(symbol));
  });

  it.each<[string, PhotoRequest]>([
    ["image", { ...symbol, image: "data:image/jpeg;base64,AAAA" }],
    ["language", { ...symbol, language: "es" }],
    ["question", { ...symbol, question: "why" }],
    ["note", { ...symbol, note: "is this the mean?" }],
    ["mode", { mode: "full", image, language: "en" }],
  ])("changes when the %s changes", (_field, other) => {
    expect(cacheKey(other)).not.toBe(cacheKey(symbol));
  });
});

describe("createResponseCache", () => {
  it("returns what was stored", () => {
    const cache = createResponseCache(2);
    cache.set("a", answer("A"));
    expect(cache.get("a")).toEqual(answer("A"));
    expect(cache.get("missing")).toBeUndefined();
  });

  it("drops the least recently used answer when full", () => {
    const cache = createResponseCache(2);
    cache.set("a", answer("A"));
    cache.set("b", answer("B"));
    cache.get("a"); // "b" is now the least recently used
    cache.set("c", answer("C"));
    expect(cache.get("b")).toBeUndefined();
    expect(cache.get("a")).toEqual(answer("A"));
    expect(cache.get("c")).toEqual(answer("C"));
  });
});
