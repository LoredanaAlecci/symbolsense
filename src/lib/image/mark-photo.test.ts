import { describe, expect, it, vi } from "vitest";
import { MARK_COLOR } from "@/lib/strokes";
import { drawMarkedPhoto } from "./mark-photo";

describe("drawMarkedPhoto", () => {
  it("draws the photo first and then the marks in image pixels", () => {
    const context = {
      drawImage: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      strokeStyle: "" as CanvasRenderingContext2D["strokeStyle"],
      lineWidth: 1,
      lineCap: "butt" as CanvasLineCap,
      lineJoin: "miter" as CanvasLineJoin,
    };
    const photo = {} as CanvasImageSource;

    drawMarkedPhoto(context, photo, [{ points: [{ x: 100, y: 50 }, { x: 140, y: 80 }], width: 9 }]);

    expect(context.drawImage).toHaveBeenCalledWith(photo, 0, 0);
    expect(context.moveTo).toHaveBeenCalledWith(100, 50);
    expect(context.lineTo).toHaveBeenCalledWith(140, 80);
    expect(context.lineWidth).toBe(9);
    expect(context.strokeStyle).toBe(MARK_COLOR);
    expect(context.drawImage.mock.invocationCallOrder[0]).toBeLessThan(context.stroke.mock.invocationCallOrder[0]);
  });

  it("draws only the photo when there are no marks", () => {
    const context = {
      drawImage: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      strokeStyle: "" as CanvasRenderingContext2D["strokeStyle"],
      lineWidth: 1,
      lineCap: "butt" as CanvasLineCap,
      lineJoin: "miter" as CanvasLineJoin,
    };
    drawMarkedPhoto(context, {} as CanvasImageSource, []);
    expect(context.stroke).not.toHaveBeenCalled();
  });
});
