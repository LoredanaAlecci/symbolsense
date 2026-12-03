import { PhotoPicker } from "@/components/PhotoPicker";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-10 text-center">
      <header className="flex flex-col gap-3">
        <h1 className="text-4xl font-semibold tracking-tight">SymbolSense</h1>
        <p className="text-lg text-zinc-600 dark:text-zinc-400">
          Snap a formula. Circle a symbol. Get it.
        </p>
      </header>
      <PhotoPicker />
    </main>
  );
}
