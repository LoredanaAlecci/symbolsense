import { describe, expect, it, vi } from "vitest";
import { paintPhoto } from "./paint-photo";

describe("paintPhoto", () => {
  it("clears the canvas and draws the photo scaled by the viewport and pixel ratio", () => {
    const context = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      drawImage: vi.fn(),
      imageSmoothingQuality: "low" as ImageSmoothingQuality,
    };
    const photo = {} as CanvasImageSource;

    paintPhoto(context, { width: 800, height: 600 }, photo, { scale: 0.5, x: 10, y: 20 }, 2);

    expect(context.clearRect).toHaveBeenCalledWith(0, 0, 800, 600);
    expect(context.setTransform).toHaveBeenLastCalledWith(1, 0, 0, 1, 20, 40);
    expect(context.drawImage).toHaveBeenCalledWith(photo, 0, 0);
    expect(context.imageSmoothingQuality).toBe("high");
  });
});
