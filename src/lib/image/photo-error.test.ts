import { describe, expect, it } from "vitest";
import { PhotoError, photoFailure } from "./photo-error";

describe("photoFailure", () => {
  it("keeps the reason of a photo the app cannot use", () => {
    expect(photoFailure(new PhotoError("unsupported"))).toBe("unsupported");
    expect(photoFailure(new PhotoError("too_large"))).toBe("too_large");
  });

  it("hides unexpected errors behind a generic failure", () => {
    expect(photoFailure(new TypeError("canvas is null"))).toBe("generic");
  });
});
