/** Longest side, in pixels, of every image the app works with and sends. */
export const MAX_IMAGE_SIDE = 1600;

interface Size {
  width: number;
  height: number;
}

/**
 * Scales a size down so its longest side is at most `maxSide`, keeping the
 * aspect ratio. Never scales up, and never returns a side shorter than 1 px.
 */
export function fitWithin(width: number, height: number, maxSide = MAX_IMAGE_SIDE): Size {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}
