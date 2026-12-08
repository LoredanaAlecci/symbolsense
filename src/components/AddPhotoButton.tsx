import type { ChangeEvent } from "react";
import { useMessages } from "./use-messages";

interface AddPhotoButtonProps {
  onFile: (file: File) => void;
}

/**
 * One button for every photo source: on phones the system menu already
 * offers both the camera and the photo library.
 */
export function AddPhotoButton({ onFile }: AddPhotoButtonProps) {
  const t = useMessages().home;
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Reset so choosing the same file again still fires a change.
    event.target.value = "";
    if (file) onFile(file);
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <label className="button-primary">
        {t.addPhoto}
        <input type="file" accept="image/*" className="sr-only" onChange={handleChange} />
      </label>
      <p className="hidden text-center text-sm text-muted pointer-fine:block">{t.dropAnywhere}</p>
    </div>
  );
}
