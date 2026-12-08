import Image from "next/image";
import { useId } from "react";
import { EXAMPLES } from "@/lib/examples";
import { exampleIdSchema, type ExampleId } from "@/lib/schemas";
import { useMessages } from "./use-messages";

interface ExamplePickerProps {
  onExample: (example: ExampleId) => void;
}

/** Three photos of real notes to try the app without a camera (SPEC 4.1). */
export function ExamplePicker({ onExample }: ExamplePickerProps) {
  const headingId = useId();
  const t = useMessages().home;
  return (
    <section aria-labelledby={headingId} className="flex w-full flex-col gap-2">
      <h2 id={headingId} className="text-center text-sm font-medium text-muted">
        {t.tryExample}
      </h2>
      <ul className="grid grid-cols-3 gap-2">
        {exampleIdSchema.options.map((id) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => onExample(id)}
              className="focus-ring block w-full cursor-pointer overflow-hidden rounded-xl border border-border transition-opacity active:opacity-80"
            >
              <Image
                src={EXAMPLES[id].src}
                alt={t.exampleAlt(t.exampleTitles[id])}
                width={1200}
                height={400}
                sizes="(min-width: 448px) 130px, 30vw"
                className="h-16 w-full object-cover"
              />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
