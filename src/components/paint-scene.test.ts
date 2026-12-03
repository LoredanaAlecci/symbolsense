import { describe, expect, it, vi } from "vitest";
import { paintScene } from "./paint-scene";

function fakeContext() {
  return {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    drawImage: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    imageSmoothingQuality: "low" as ImageSmoothingQuality,
    strokeStyle: "" as CanvasRenderingContext2D["strokeStyle"],
    lineWidth: 1,
    lineCap: "butt" as CanvasLineCap,
    lineJoin: "miter" as CanvasLineJoin,
  };
}

describe("paintScene", () => {
  it("clears the canvas and draws the photo scaled by the viewport and pixel ratio", () => {
    const context = fakeContext();
    const photo = {} as CanvasImageSource;

    paintScene(context, { width: 800, height: 600 }, photo, [], { scale: 0.5, x: 10, y: 20 }, 2);

    expect(context.clearRect).toHaveBeenCalledWith(0, 0, 800, 600);
    expect(context.setTransform).toHaveBeenLastCalledWith(1, 0, 0, 1, 20, 40);
    expect(context.drawImage).toHaveBeenCalledWith(photo, 0, 0);
    expect(context.imageSmoothingQuality).toBe("high");
    expect(context.stroke).not.toHaveBeenCalled();
  });

  it("draws the marks after the photo, in image coordinates", () => {
    const context = fakeContext();
    const stroke = { points: [{ x: 1, y: 2 }, { x: 3, y: 4 }], width: 6 };

    paintScene(context, { width: 10, height: 10 }, {} as CanvasImageSource, [stroke], { scale: 1, x: 0, y: 0 }, 1);

    expect(context.moveTo).toHaveBeenCalledWith(1, 2);
    expect(context.lineTo).toHaveBeenCalledWith(3, 4);
    expect(context.lineWidth).toBe(6);
    expect(context.drawImage.mock.invocationCallOrder[0]).toBeLessThan(
      context.stroke.mock.invocationCallOrder[0],
    );
  });
});
