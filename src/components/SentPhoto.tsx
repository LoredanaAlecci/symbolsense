import Image from "next/image";
import type { ExplainRequest } from "@/lib/schemas";

interface SentPhotoProps {
  photo: HTMLCanvasElement;
  request: ExplainRequest;
}

/** A thumbnail of the image that was sent, red marks included. */
export function SentPhoto({ photo, request }: SentPhotoProps) {
  if (!("image" in request)) return null;
  return (
    <Image
      src={request.image}
      alt={request.mode === "symbol" ? "Your photo, with the symbol you circled" : "Your photo"}
      width={photo.width}
      height={photo.height}
      unoptimized
      className="mx-auto h-auto max-h-36 w-auto max-w-full rounded-xl object-contain"
    />
  );
}
