type PhotoErrorCode = "unsupported" | "too_large";

/** A photo the app cannot use, with a code the interface turns into a friendly message. */
export class PhotoError extends Error {
  constructor(readonly code: PhotoErrorCode) {
    super(`Photo cannot be used: ${code}`);
    this.name = "PhotoError";
  }
}
