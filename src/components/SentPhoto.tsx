import Image from "next/image";
import type { ExplainRequest } from "@/lib/schemas";

interface SentPhotoProps {
  photo: HTMLCanvasElement;
  request: ExplainRequest;
  /** The marked image as a data URL. */
  preview: string;
}

/** A thumbnail of the photo that was asked about, red marks included. */
export function SentPhoto({ photo, request, preview }: SentPhotoProps) {
  return (
    <Image
      src={preview}
      alt={request.mode === "symbol" ? "Your photo, with the symbol you circled" : "Your photo"}
      width={photo.width}
      height={photo.height}
      unoptimized
      className="mx-auto h-auto max-h-36 w-auto max-w-full rounded-xl object-contain"
    />
  );
}
