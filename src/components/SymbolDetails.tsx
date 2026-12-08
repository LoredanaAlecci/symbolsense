import type { ReactNode } from "react";
import type { ExplainResponse } from "@/lib/schemas";
import { RichText } from "./RichText";
import { Tex } from "./Tex";
import { useMessages } from "./use-messages";

type FullAnswer = Extract<ExplainResponse, { mode: "full" }>;
type SymbolExplanation = FullAnswer["symbols"][number];

interface SymbolDetailsProps {
  symbol: SymbolExplanation;
  /** Heading level: the symbol card is a main section, full-mode symbols sit under the summary. */
  as: "h2" | "h3";
  size: "large" | "small";
  /** Extra rows, such as the answer to the user's question. */
  children?: ReactNode;
}

/** One labelled line of an explanation, inside a <dl>. */
export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-sm font-medium text-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** One symbol: how it looks, its name, how to read it and what it means here. */
export function SymbolDetails({ symbol, as: Heading, size, children }: SymbolDetailsProps) {
  const t = useMessages().result;
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-border p-4">
      <div className="flex items-center gap-3">
        <Tex latex={symbol.latex} className={size === "large" ? "text-3xl" : "text-xl"} />
        <Heading className={size === "large" ? "text-xl font-semibold" : "text-base font-semibold"}>
          <RichText text={symbol.name} />
        </Heading>
      </div>
      <dl className="flex flex-col gap-3">
        <DetailRow label={t.howToRead}>
          <RichText text={symbol.howToRead} />
        </DetailRow>
        <DetailRow label={t.meaningHere}>
          <RichText text={symbol.meaning} />
        </DetailRow>
        {children}
      </dl>
      {symbol.pitfall && (
        <p className="rounded-xl bg-surface px-3 py-2 text-sm">
          <strong className="font-semibold">{t.watchOut}</strong> <RichText text={symbol.pitfall} />
        </p>
      )}
    </section>
  );
}
