import { QUESTION_LABELS, type Question } from "@/lib/explain";
import { questionSchema } from "@/lib/schemas";

interface QuickQuestionsProps {
  value: Question;
  onChange: (question: Question) => void;
}

/** One-tap questions about the circled symbol. */
export function QuickQuestions({ value, onChange }: QuickQuestionsProps) {
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">What do you want to know about the symbol?</legend>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {questionSchema.options.map((question) => (
          <label
            key={question}
            className="focus-ring flex h-10 shrink-0 cursor-pointer items-center rounded-full border border-border px-4 text-sm font-medium has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground"
          >
            <input
              type="radio"
              name="question"
              value={question}
              checked={value === question}
              onChange={() => onChange(question)}
              className="sr-only"
            />
            {QUESTION_LABELS[question]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
