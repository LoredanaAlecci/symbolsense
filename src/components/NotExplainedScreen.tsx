import type { ExplainRequest } from "@/lib/schemas";
import { RichText } from "./RichText";
import { Screen } from "./Screen";
import { SentPhoto } from "./SentPhoto";
import { useMessages } from "./use-messages";

interface NotExplainedScreenProps {
  photo: HTMLCanvasElement;
  request: ExplainRequest;
  preview: string;
  status: "no_formula" | "unclear_mark";
  message: string;
  onAdjustMarks: () => void;
  onNewPhoto: () => void;
}

/** The AI found no formula, or could not tell what was circled (SPEC 4.4). */
export function NotExplainedScreen({ photo, request, preview, status, message, onAdjustMarks, onNewPhoto }: NotExplainedScreenProps) {
  const unclear = status === "unclear_mark";
  const t = useMessages().result;
  // The likely fix comes first: circle again, or take a better photo.
  const actions = unclear
    ? [
        { label: t.circleAgain, onClick: onAdjustMarks },
        { label: t.newPhoto, onClick: onNewPhoto },
      ]
    : [
        { label: t.newPhoto, onClick: onNewPhoto },
        { label: t.backToPhoto, onClick: onAdjustMarks },
      ];

  return (
    <Screen
      title={unclear ? t.circleAgain : t.noFormula}
      focusTitle
      actions={actions.map(({ label, onClick }, index) => (
        <button key={label} type="button" className={index === 0 ? "button-primary" : "button-secondary"} onClick={onClick}>
          {label}
        </button>
      ))}
    >
      <SentPhoto photo={photo} request={request} preview={preview} />
      <p>
        <RichText text={message} />
      </p>
      <p className="text-sm text-muted">
        {unclear ? t.circleAgainHint : t.noFormulaHint}
      </p>
    </Screen>
  );
}
