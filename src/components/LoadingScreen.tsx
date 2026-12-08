import { useMessages } from "./use-messages";

/** Shown while a photo is decoded and resized: usually a fraction of a second. */
export function LoadingScreen() {
  const t = useMessages().home;
  return (
    <main className="flex flex-1 items-center justify-center px-6">
      <p role="status" className="animate-pulse text-muted">
        {t.readingPhoto}
      </p>
    </main>
  );
}
