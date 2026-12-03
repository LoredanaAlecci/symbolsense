import { PhotoError } from "@/lib/image/photo-error";
import { decodedByteLength } from "@/lib/schemas";

export type PickerState =
  | { status: "idle" | "loading" }
  | { status: "ready"; photo: HTMLCanvasElement; dataUrl: string }
  | { status: "error"; message: string };

const ERROR_MESSAGES = {
  unsupported: "We can't open this file. Try a JPEG or PNG photo.",
  too_large: "This photo is too large. Try a smaller one.",
  generic: "Something went wrong while reading the photo. Please try again.",
};

/** Turns any error thrown while preparing a photo into a friendly message. */
export function photoErrorMessage(error: unknown): string {
  return error instanceof PhotoError ? ERROR_MESSAGES[error.code] : ERROR_MESSAGES.generic;
}

/** The short status line shown under the picker. */
export function statusText(state: PickerState): string {
  switch (state.status) {
    case "idle":
      return "";
    case "loading":
      return "Reading your photo…";
    case "error":
      return state.message;
    case "ready": {
      const kilobytes = Math.round(decodedByteLength(state.dataUrl) / 1024);
      return `${state.photo.width} × ${state.photo.height} · ${kilobytes} KB`;
    }
  }
}
