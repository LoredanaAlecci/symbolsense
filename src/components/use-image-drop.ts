"use client";

import { useRef, useState, type DragEvent } from "react";
import { pickPhotoFile } from "@/lib/image/pick-file";

const hasFiles = (event: DragEvent) => event.dataTransfer.types.includes("Files");

/** Lets the user drop a photo anywhere on an element (desktop). */
export function useImageDrop(onFile: (file: File) => void) {
  const [dragging, setDragging] = useState(false);
  // Entering a child fires dragleave on the parent: count to know when we really left.
  const depth = useRef(0);

  const dropHandlers = {
    onDragEnter(event: DragEvent) {
      if (!hasFiles(event)) return;
      depth.current += 1;
      setDragging(true);
    },
    onDragOver(event: DragEvent) {
      if (hasFiles(event)) event.preventDefault();
    },
    onDragLeave() {
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setDragging(false);
    },
    onDrop(event: DragEvent) {
      event.preventDefault();
      depth.current = 0;
      setDragging(false);
      const file = pickPhotoFile([...event.dataTransfer.files]);
      if (file) onFile(file);
    },
  };

  return { dragging, dropHandlers };
}
