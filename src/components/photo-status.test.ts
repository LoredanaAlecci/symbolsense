import { describe, expect, it } from "vitest";
import { PhotoError } from "@/lib/image/photo-error";
import { photoErrorMessage, statusText } from "./photo-status";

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

describe("statusText", () => {
  it("is empty before a photo is chosen", () => {
    expect(statusText({ status: "idle" })).toBe("");
  });

  it("tells the user the photo is being read", () => {
    expect(statusText({ status: "loading" })).toBe("Reading your photo…");
  });

  it("shows the error message", () => {
    expect(statusText({ status: "error", message: "Oops." })).toBe("Oops.");
  });

  it("shows the final size and weight", () => {
    const dataUrl = `data:image/jpeg;base64,${Buffer.alloc(2048).toString("base64")}`;
    const photo = { width: 1600, height: 512 } as HTMLCanvasElement;
    expect(statusText({ status: "ready", photo, dataUrl })).toBe(
      "1600 × 512 · 2 KB",
    );
  });
});
