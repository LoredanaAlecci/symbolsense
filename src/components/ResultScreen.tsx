import { answerLabel, wholeFormulaRequest } from "@/lib/explain";
import type { ExplainRequest, ExplainResponse } from "@/lib/schemas";
import { ExplanationView } from "./ExplanationView";
import { NotExplainedScreen } from "./NotExplainedScreen";
import { Screen } from "./Screen";
import { SentPhoto } from "./SentPhoto";

interface ResultScreenProps {
  photo: HTMLCanvasElement;
  request: ExplainRequest;
  preview: string;
  response: ExplainResponse;
  onAskAgain: (request: ExplainRequest) => void;
  onAdjustMarks: () => void;
  onCircleAnother: () => void;
  onNewPhoto: () => void;
}

/** The AI's answer (SPEC 4.3), or why it could not give one (SPEC 4.4). */
export function ResultScreen(props: ResultScreenProps) {
  const { photo, request, preview, response, onAskAgain, onAdjustMarks, onCircleAnother, onNewPhoto } = props;

  if (response.status !== "ok") {
    return (
      <NotExplainedScreen
        photo={photo}
        request={request}
        preview={preview}
        status={response.status}
        message={response.message}
        onAdjustMarks={onAdjustMarks}
        onNewPhoto={onNewPhoto}
      />
    );
  }

  return (
    <Screen
      title={response.context}
      focusTitle
      actions={
        <>
          <button type="button" className="button-primary" onClick={onCircleAnother}>
            Circle another symbol
          </button>
          <button type="button" className="button-secondary" onClick={onNewPhoto}>
            New photo
          </button>
        </>
      }
    >
      <SentPhoto photo={photo} request={request} preview={preview} />
      <ExplanationView
        answer={response}
        questionLabel={answerLabel(request)}
        onWholeFormula={() => onAskAgain(wholeFormulaRequest(request))}
      />
    </Screen>
  );
}
