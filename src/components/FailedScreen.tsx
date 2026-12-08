import type { ExplainRequest } from "@/lib/schemas";
import { Screen } from "./Screen";
import { SentPhoto } from "./SentPhoto";

interface FailedScreenProps {
  photo: HTMLCanvasElement;
  request: ExplainRequest;
  preview: string;
  message: string;
  onRetry: () => void;
  onAdjustMarks: () => void;
}

/** The request failed (offline, AI limit, server error): a friendly message and a way out. */
export function FailedScreen({ photo, request, preview, message, onRetry, onAdjustMarks }: FailedScreenProps) {
  return (
    <Screen
      title="That didn't work"
      focusTitle
      actions={
        <>
          <button type="button" className="button-primary" onClick={onRetry}>
            Try again
          </button>
          <button type="button" className="button-secondary" onClick={onAdjustMarks}>
            Back to the photo
          </button>
        </>
      }
    >
      <SentPhoto photo={photo} request={request} preview={preview} />
      <p role="alert">{message}</p>
    </Screen>
  );
}
