"use client";

import Image from "next/image";
import { useState, type ChangeEvent } from "react";
import { toJpegDataUrl } from "@/lib/image/encode";
import { loadPhoto } from "@/lib/image/load-photo";
import { photoErrorMessage, statusText, type PickerState } from "./photo-status";

// Provisional picker to check photo preparation; step 6 turns it into the real one.

export function PhotoPicker() {
  const [state, setState] = useState<PickerState>({ status: "idle" });

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setState({ status: "loading" });
    try {
      const canvas = await loadPhoto(file);
      const dataUrl = toJpegDataUrl(canvas);
      setState({ status: "ready", dataUrl, width: canvas.width, height: canvas.height });
    } catch (error) {
      setState({ status: "error", message: photoErrorMessage(error) });
    }
  }

  return (
    <section className="flex w-full max-w-xl flex-col items-center gap-4">
      <label className="cursor-pointer rounded-full bg-zinc-900 px-6 py-3 font-medium text-white focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:focus-within:outline-zinc-100">
        Choose a photo
        <input type="file" accept="image/*" className="sr-only" onChange={handleChange} />
      </label>

      <p aria-live="polite" className="text-sm text-zinc-600 dark:text-zinc-400">
        {statusText(state)}
      </p>

      {state.status === "ready" && (
        <Image
          src={state.dataUrl}
          alt="Your prepared photo"
          width={state.width}
          height={state.height}
          unoptimized
          className="h-auto w-full rounded-lg"
        />
      )}
    </section>
  );
}
