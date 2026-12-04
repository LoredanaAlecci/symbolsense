import { describe, expect, it } from "vitest";
import { PhotoError } from "@/lib/image/photo-error";
import { photoErrorMessage } from "./photo-error-message";

describe("photoErrorMessage", () => {
  it("explains unsupported files", () => {
    expect(photoErrorMessage(new PhotoError("unsupported"))).toMatch(/JPEG or PNG/);
  });

  it("explains photos that are too large", () => {
    expect(photoErrorMessage(new PhotoError("too_large"))).toMatch(/too large/);
  });

  it("hides technical details of unexpected errors", () => {
    const message = photoErrorMessage(new TypeError("canvas is null"));
    expect(message).toMatch(/try again/);
    expect(message).not.toMatch(/canvas/);
  });
});
