import { MarkingCanvas } from "./MarkingCanvas";

interface MarkingScreenProps {
  photo: HTMLCanvasElement;
  onRetake: () => void;
}

/** Circle a symbol on the photo, or take another one. */
export function MarkingScreen({ photo, onRetake }: MarkingScreenProps) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-3 px-4 pt-[max(env(safe-area-inset-top),1rem)] pb-[max(env(safe-area-inset-bottom),1rem)]">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Circle a symbol</h1>
        <button type="button" onClick={onRetake} className="focus-ring rounded-full px-4 py-2 font-medium text-muted">
          Retake
        </button>
      </div>
      <MarkingCanvas photo={photo} />
    </main>
  );
}
