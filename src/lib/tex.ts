import katex from "katex";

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
