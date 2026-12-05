import katex from "katex";

type Segment = { kind: "text" | "math"; value: string };

// $…$ (or $$…$$) with something inside. A lone dollar sign stays as text.
const INLINE_MATH = /\$\$([^$]+?)\$\$|\$([^$\n]+?)\$/g;

/** Splits the AI's prose into plain text and the math it wrote between dollar signs. */
export function splitMath(text: string): Segment[] {
  const segments: Segment[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE_MATH)) {
    if (match.index > last) segments.push({ kind: "text", value: text.slice(last, match.index) });
    segments.push({ kind: "math", value: (match[1] ?? match[2]).trim() });
    last = match.index + match[0].length;
  }
  if (last < text.length) segments.push({ kind: "text", value: text.slice(last) });
  return segments;
}

/**
 * LaTeX from the AI as KaTeX HTML. KaTeX's defaults suit untrusted input:
 * `trust: false` blocks links and raw HTML, and a broken formula is shown in
 * red instead of throwing.
 */
export function renderTex(latex: string, displayMode = false): string {
  return katex.renderToString(latex, {
    displayMode,
    throwOnError: false,
    trust: false,
    // Unusual but valid input (such as a typed μ) is fine: no console warnings.
    strict: "ignore",
    output: "htmlAndMathml",
  });
}
