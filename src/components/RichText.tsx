import { splitMath } from "@/lib/tex";
import { Tex } from "./Tex";

/** The AI's prose, with the math it wrote between dollar signs rendered by KaTeX. */
export function RichText({ text }: { text: string }) {
  return splitMath(text).map((segment, index) =>
    segment.kind === "math" ? <Tex key={index} latex={segment.value} /> : <span key={index}>{segment.value}</span>,
  );
}
