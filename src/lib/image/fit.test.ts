import { describe, expect, it } from "vitest";
import { fitWithin, MAX_IMAGE_SIDE } from "./fit";

describe("fitWithin", () => {
  it.each([
    ["a landscape photo", [4032, 3024], { width: 1600, height: 1200 }],
    ["a portrait photo", [3024, 4032], { width: 1200, height: 1600 }],
    ["a square photo", [3000, 3000], { width: 1600, height: 1600 }],
    ["an image at the limit", [1600, 900], { width: 1600, height: 900 }],
    ["a small image, without upscaling", [1196, 344], { width: 1196, height: 344 }],
    ["a size that needs rounding", [2048, 655], { width: 1600, height: 512 }],
    ["an extreme panorama", [100000, 20], { width: 1600, height: 1 }],
    ["an extreme vertical strip", [20, 100000], { width: 1, height: 1600 }],
  ])("fits %s", (_label, [width, height], expected) => {
    expect(fitWithin(width, height)).toEqual(expected);
  });

  it("uses 1600 px as the default limit", () => {
    expect(MAX_IMAGE_SIDE).toBe(1600);
  });

  it("accepts a custom limit", () => {
    expect(fitWithin(800, 400, 200)).toEqual({ width: 200, height: 100 });
  });
});
