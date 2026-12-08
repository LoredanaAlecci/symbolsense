import type { ExplainFailure } from "@/lib/explain-client";
import type { ExplainRequest } from "@/lib/schemas";
import { Screen } from "./Screen";
import { SentPhoto } from "./SentPhoto";
import { useMessages } from "./use-messages";

interface FailedScreenProps {
  photo: HTMLCanvasElement;
  request: ExplainRequest;
  preview: string;
  failure: ExplainFailure;
  onRetry: () => void;
  onAdjustMarks: () => void;
}

/** The request failed (offline, AI limit, server error): a friendly message and a way out. */
export function FailedScreen({ photo, request, preview, failure, onRetry, onAdjustMarks }: FailedScreenProps) {
  const messages = useMessages();
  const t = messages.result;
  return (
    <Screen
      title={t.failed}
      focusTitle
      actions={
        <>
          <button type="button" className="button-primary" onClick={onRetry}>
            {t.tryAgain}
          </button>
          <button type="button" className="button-secondary" onClick={onAdjustMarks}>
            {t.backToPhoto}
          </button>
        </>
      }
    >
      <SentPhoto photo={photo} request={request} preview={preview} />
      <p role="alert">{messages.failures[failure]}</p>
    </Screen>
  );
}
