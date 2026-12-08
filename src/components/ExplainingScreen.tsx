import type { ExplainRequest } from "@/lib/schemas";
import { SentPhoto } from "./SentPhoto";
import { useMessages } from "./use-messages";

interface ExplainingScreenProps {
  photo: HTMLCanvasElement;
  request: ExplainRequest;
  preview: string;
}

/** While the AI reads the photo: a skeleton of the answer to come (SPEC 4.4). */
export function ExplainingScreen({ photo, request, preview }: ExplainingScreenProps) {
  const t = useMessages().result;
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 pt-[max(env(safe-area-inset-top),1rem)]">
      <h1 role="status" className="text-lg font-semibold">
        {t.reading}
      </h1>
      <SentPhoto photo={photo} request={request} preview={preview} />
      <div aria-hidden="true" className="flex animate-pulse flex-col gap-3">
        <div className="mx-auto h-10 w-3/4 rounded-lg bg-surface" />
        <div className="flex flex-col gap-3 rounded-2xl border border-border p-4">
          <div className="h-8 w-1/3 rounded-lg bg-surface" />
          <div className="h-4 w-full rounded bg-surface" />
          <div className="h-4 w-5/6 rounded bg-surface" />
          <div className="h-4 w-2/3 rounded bg-surface" />
        </div>
      </div>
    </main>
  );
}
