/**
 * An error's type and HTTP status (Gemini's ApiError has one), for logs.
 * Never its message: messages can echo parts of the request, such as the photo or the note.
 */
export function describeFailure(error: unknown): string {
  if (!(error instanceof Error)) return typeof error;
  return "status" in error && typeof error.status === "number" ? `${error.name} ${error.status}` : error.name;
}
