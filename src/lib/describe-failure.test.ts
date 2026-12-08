import { ApiError } from "@google/genai";
import { describe, expect, it } from "vitest";
import { describeFailure } from "./describe-failure";

describe("describeFailure", () => {
  it("names the error type, without its message", () => {
    expect(describeFailure(new TypeError("data:image/jpeg;base64,secret"))).toBe("TypeError");
  });

  it("adds the HTTP status of Gemini errors", () => {
    expect(describeFailure(new ApiError({ message: "request details", status: 503 }))).toBe("ApiError 503");
  });

  it("names the type of things that are not errors", () => {
    expect(describeFailure("a private note")).toBe("string");
  });
});
