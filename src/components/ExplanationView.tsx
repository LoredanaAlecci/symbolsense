import type { ExplainResponse } from "@/lib/schemas";
import { RichText } from "./RichText";
import { DetailRow, SymbolDetails } from "./SymbolDetails";
import { Tex } from "./Tex";

type Answer = Extract<ExplainResponse, { status: "ok" }>;

interface ExplanationViewProps {
  answer: Answer;
  /** Label for the answer to the user's question or note, in symbol mode. */
  questionLabel: string;
  onWholeFormula: () => void;
}

/** The recognised formula, then one symbol (symbol mode) or all of them (full mode). */
export function ExplanationView({ answer, questionLabel, onWholeFormula }: ExplanationViewProps) {
  return (
    <>
      <Tex latex={answer.formulaLatex} display className="rounded-2xl bg-surface px-3 text-lg" />

      {answer.mode === "symbol" ? (
        <>
          <SymbolDetails symbol={answer.symbol} as="h2" size="large">
            {answer.symbol.answer && (
              <DetailRow label={questionLabel}>
                <RichText text={answer.symbol.answer} />
              </DetailRow>
            )}
          </SymbolDetails>
          <button
            type="button"
            onClick={onWholeFormula}
            className="focus-ring mx-auto cursor-pointer rounded-full px-3 py-1 text-sm font-medium text-muted underline underline-offset-4"
          >
            Explain the whole formula
          </button>
        </>
      ) : (
        <>
          <p>
            <RichText text={answer.summary} />
          </p>
          {answer.otherFormulasDetected && (
            <p role="note" className="rounded-xl bg-surface px-3 py-2 text-sm">
              There are other formulas in this photo — circle one to explain it instead.
            </p>
          )}
          <h2 className="sr-only">Symbols</h2>
          {answer.symbols.map((symbol, index) => (
            <SymbolDetails key={`${index}-${symbol.latex}`} symbol={symbol} as="h3" size="small" />
          ))}
        </>
      )}
    </>
  );
}
