import { describe, expect, it } from "vitest";
import { pickPhotoFile } from "./pick-file";

describe("pickPhotoFile", () => {
  it("picks the first image", () => {
    const files = [{ type: "application/pdf" }, { type: "image/png" }, { type: "image/jpeg" }];
    expect(pickPhotoFile(files)).toBe(files[1]);
  });

  it("falls back to the first file so the user sees why it cannot be used", () => {
    const files = [{ type: "text/plain" }, { type: "" }];
    expect(pickPhotoFile(files)).toBe(files[0]);
  });

  it("returns null when nothing was dropped", () => {
    expect(pickPhotoFile([])).toBeNull();
  });
});
