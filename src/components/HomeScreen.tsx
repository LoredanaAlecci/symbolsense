"use client";

import type { PhotoFailure } from "@/lib/image/photo-error";
import type { ExampleId } from "@/lib/schemas";
import { AddPhotoButton } from "./AddPhotoButton";
import { ExamplePicker } from "./ExamplePicker";
import { LanguageSelect } from "./LanguageSelect";
import { useImageDrop } from "./use-image-drop";
import { useMessages } from "./use-messages";

interface HomeScreenProps {
  error: PhotoFailure | null;
  onFile: (file: File) => void;
  onExample: (example: ExampleId) => void;
}

/** Start screen: the actions sit at the bottom, within reach of the thumb. */
export function HomeScreen({ error, onFile, onExample }: HomeScreenProps) {
  const { dragging, dropHandlers } = useImageDrop(onFile);
  const messages = useMessages();
  const t = messages.home;

  return (
    <main
      {...dropHandlers}
      className="relative mx-auto flex w-full max-w-md flex-1 flex-col px-6 pt-[max(env(safe-area-inset-top),3rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)]"
    >
      <header className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <h1 className="text-4xl font-semibold tracking-tight">SymbolSense</h1>
        <p className="text-lg text-muted">{t.tagline}</p>
      </header>

      <div className="flex flex-col items-center gap-4">
        {error && (
          <p role="alert" className="text-center text-sm text-danger">
            {messages.photoErrors[error]}
          </p>
        )}
        <AddPhotoButton onFile={onFile} />
        <ExamplePicker onExample={onExample} />
        <LanguageSelect />
        <p className="text-center text-xs text-muted">{t.privacy}</p>
      </div>

      {dragging && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 flex items-center justify-center rounded-3xl border-2 border-dashed border-foreground bg-background/90 text-lg font-medium"
        >
          {t.dropHere}
        </div>
      )}
    </main>
  );
}
