import type { ExplainRequest } from "@/lib/schemas";
import { RichText } from "./RichText";
import { Screen } from "./Screen";
import { SentPhoto } from "./SentPhoto";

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
  // The likely fix comes first: circle again, or take a better photo.
  const actions = unclear
    ? [
        { label: "Circle it again", onClick: onAdjustMarks },
        { label: "New photo", onClick: onNewPhoto },
      ]
    : [
        { label: "New photo", onClick: onNewPhoto },
        { label: "Back to the photo", onClick: onAdjustMarks },
      ];

  return (
    <Screen
      title={unclear ? "Circle it again" : "No formula found"}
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
        {unclear
          ? "Draw the circle a little wider, around just one symbol."
          : "Try getting closer and making sure the formula is in focus."}
      </p>
    </Screen>
  );
}
