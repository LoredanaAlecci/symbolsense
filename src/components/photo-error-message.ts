import { PhotoError } from "@/lib/image/photo-error";

const ERROR_MESSAGES = {
  unsupported: "We can't open this file. Try a JPEG or PNG photo.",
  too_large: "This photo is too large. Try a smaller one.",
  generic: "Something went wrong while reading the photo. Please try again.",
};

/** Turns any error thrown while preparing a photo into a friendly message. */
export function photoErrorMessage(error: unknown): string {
  return error instanceof PhotoError ? ERROR_MESSAGES[error.code] : ERROR_MESSAGES.generic;
}
