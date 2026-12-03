import { describe, expect, it } from "vitest";
import {
  clampViewport,
  fitViewport,
  MAX_ZOOM,
  panBy,
  pinch,
  resizeViewport,
  zoomAt,
  type Frame,
  type Point,
  type Viewport,
} from "./viewport";

// A wide formula photo on a square phone-sized view: fits at scale 0.25.
const frame: Frame = { image: { width: 1600, height: 400 }, view: { width: 400, height: 400 } };
const fit: Viewport = { scale: 0.25, x: 0, y: 150 };

function toView(viewport: Viewport, imagePoint: Point): Point {
  return {
    x: imagePoint.x * viewport.scale + viewport.x,
    y: imagePoint.y * viewport.scale + viewport.y,
  };
}

function toImage(viewport: Viewport, viewPoint: Point): Point {
  return {
    x: (viewPoint.x - viewport.x) / viewport.scale,
    y: (viewPoint.y - viewport.y) / viewport.scale,
  };
}

describe("fitViewport", () => {
  it("fits a wide image to the view width and centres it vertically", () => {
    expect(fitViewport(frame)).toEqual(fit);
  });

  it("fits a tall image to the view height and centres it horizontally", () => {
    const tall: Frame = { image: { width: 300, height: 1200 }, view: { width: 400, height: 600 } };
    expect(fitViewport(tall)).toEqual({ scale: 0.5, x: 125, y: 0 });
  });
});

describe("zoomAt", () => {
  it("keeps the image point under the focus in place", () => {
    const focus = { x: 100, y: 200 };
    const before = toImage(fit, focus);
    const zoomed = zoomAt(fit, 2, focus, frame);
    expect(zoomed.scale).toBe(0.5);
    expect(toView(zoomed, before)).toEqual(focus);
  });

  it("does not zoom out beyond fitting the whole image", () => {
    expect(zoomAt(fit, 0.5, { x: 200, y: 200 }, frame)).toEqual(fit);
  });

  it(`does not zoom in beyond ${MAX_ZOOM}× the fitted scale`, () => {
    const zoomed = zoomAt(fit, 100, { x: 200, y: 200 }, frame);
    expect(zoomed.scale).toBe(0.25 * MAX_ZOOM);
  });
});

describe("clampViewport", () => {
  it("centres an axis where the image is smaller than the view", () => {
    expect(clampViewport({ scale: 0.25, x: 0, y: -500 }, frame)).toEqual(fit);
  });

  it("does not leave a gap at the left or top edge", () => {
    expect(clampViewport({ scale: 1, x: 50, y: 30 }, frame)).toEqual({ scale: 1, x: 0, y: 0 });
  });

  it("does not leave a gap at the right or bottom edge", () => {
    expect(clampViewport({ scale: 1, x: -5000, y: -5000 }, frame)).toEqual({
      scale: 1,
      x: 400 - 1600,
      y: 400 - 400,
    });
  });
});

describe("panBy", () => {
  it("moves a zoomed-in image", () => {
    const zoomed: Viewport = { scale: 1, x: -600, y: 0 };
    expect(panBy(zoomed, 100, 0, frame)).toEqual({ scale: 1, x: -500, y: 0 });
  });

  it("does not move an image that already fits", () => {
    expect(panBy(fit, 100, 100, frame)).toEqual(fit);
  });
});

describe("pinch", () => {
  it("zooms around the midpoint when the fingers spread apart", () => {
    const before = [
      { x: 150, y: 200 },
      { x: 250, y: 200 },
    ] as const;
    const after = [
      { x: 100, y: 200 },
      { x: 300, y: 200 },
    ] as const;
    const imagePoint = toImage(fit, { x: 200, y: 200 });
    const zoomed = pinch(fit, before, after, frame);
    expect(zoomed.scale).toBe(0.5);
    expect(toView(zoomed, imagePoint)).toEqual({ x: 200, y: 200 });
  });

  it("pans when both fingers move together", () => {
    const zoomed: Viewport = { scale: 1, x: -600, y: 0 };
    const before = [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
    ] as const;
    const after = [
      { x: 60, y: 120 },
      { x: 160, y: 120 },
    ] as const;
    expect(pinch(zoomed, before, after, frame)).toEqual({ scale: 1, x: -640, y: 0 });
  });

  it("ignores a pinch that starts with both fingers on the same spot", () => {
    const same = [
      { x: 200, y: 200 },
      { x: 200, y: 200 },
    ] as const;
    expect(pinch(fit, same, same, frame)).toEqual(fit);
  });
});

describe("resizeViewport", () => {
  it("fits the image the first time the view is measured", () => {
    expect(resizeViewport(null, frame)).toEqual(fit);
  });

  it("keeps the current zoom when the view changes size", () => {
    const zoomed: Viewport = { scale: 1, x: -600, y: 0 };
    const taller: Frame = { ...frame, view: { width: 400, height: 500 } };
    expect(resizeViewport(zoomed, taller)).toEqual({ scale: 1, x: -600, y: 50 });
  });
});
