interface FileLike {
  type: string;
}

/**
 * The file to use from a drop or a picker: the first image if there is one,
 * otherwise the first file, so the user gets a clear error instead of nothing.
 */
export function pickPhotoFile<T extends FileLike>(files: readonly T[]): T | null {
  return files.find((file) => file.type.startsWith("image/")) ?? files[0] ?? null;
}
