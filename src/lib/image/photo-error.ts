type PhotoErrorCode = "unsupported" | "too_large";

/** A photo the app cannot use, with a code the interface turns into a friendly message. */
export class PhotoError extends Error {
  constructor(readonly code: PhotoErrorCode) {
    super(`Photo cannot be used: ${code}`);
    this.name = "PhotoError";
  }
}

/** Why a photo could not be used: a known reason, or "generic" for anything unexpected. */
export type PhotoFailure = PhotoErrorCode | "generic";

/** Turns any error thrown while preparing a photo into a code the interface can translate. */
export function photoFailure(error: unknown): PhotoFailure {
  return error instanceof PhotoError ? error.code : "generic";
}
