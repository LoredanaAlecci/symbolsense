import Image from "next/image";
import type { ExplainRequest } from "@/lib/schemas";

interface RequestPreviewProps {
  request: ExplainRequest;
  onBack: () => void;
}

// Provisional screen to check the request before the API exists; step 8 replaces it.

/** Shows exactly what would be sent to the AI. */
export function RequestPreview({ request, onBack }: RequestPreviewProps) {
  const { image, ...details } = "image" in request ? request : { ...request, image: null };
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 py-6">
      <h1 className="text-lg font-semibold">Request preview</h1>
      {image && (
        <Image src={image} alt="The image that would be sent" width={1600} height={1600} unoptimized className="h-auto w-full rounded-xl" />
      )}
      <pre className="overflow-x-auto rounded-xl bg-surface p-4 text-sm">{JSON.stringify(details, null, 2)}</pre>
      <button type="button" className="button-secondary" onClick={onBack}>
        Back
      </button>
    </main>
  );
}
