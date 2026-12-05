import "katex/dist/katex.min.css";
import { renderTex } from "@/lib/tex";

interface TexProps {
  latex: string;
  /** A whole formula on its own line, scrolling sideways if it is too wide. */
  display?: boolean;
  className?: string;
}

/** LaTeX rendered with KaTeX (safe for the AI's output: see renderTex). */
export function Tex({ latex, display = false, className = "" }: TexProps) {
  const html = { __html: renderTex(latex, display) };
  return display ? (
    <div className={`overflow-x-auto ${className}`} dangerouslySetInnerHTML={html} />
  ) : (
    <span className={className} dangerouslySetInnerHTML={html} />
  );
}
