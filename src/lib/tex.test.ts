import { describe, expect, it } from "vitest";
import { renderTex, splitMath } from "./tex";

describe("splitMath", () => {
  it("separates the math written between dollar signs", () => {
    expect(splitMath("Not $\\mu$, but $\\bar{x}$.")).toEqual([
      { kind: "text", value: "Not " },
      { kind: "math", value: "\\mu" },
      { kind: "text", value: ", but " },
      { kind: "math", value: "\\bar{x}" },
      { kind: "text", value: "." },
    ]);
  });

  it("accepts double dollar signs too", () => {
    expect(splitMath("so $$ n - 1 $$")).toEqual([
      { kind: "text", value: "so " },
      { kind: "math", value: "n - 1" },
    ]);
  });

  it.each([
    ["plain text", "The sample mean."],
    ["a lone dollar sign", "It costs $5 here."],
    ["an empty pair", "Nothing $$ here."],
  ])("keeps %s as text", (_label, text) => {
    expect(splitMath(text)).toEqual([{ kind: "text", value: text }]);
  });

  it("returns nothing for an empty string", () => {
    expect(splitMath("")).toEqual([]);
  });
});

describe("renderTex", () => {
  it("renders LaTeX as KaTeX HTML with MathML for screen readers", () => {
    const html = renderTex("\\bar{x}");
    expect(html).toContain('class="katex"');
    expect(html).toContain("<math");
  });

  it("uses display mode for whole formulas", () => {
    expect(renderTex("x^2", true)).toContain("katex-display");
  });

  it("shows broken LaTeX instead of throwing", () => {
    expect(() => renderTex("\\frac{1}{")).not.toThrow();
    expect(renderTex("\\frac{1}{")).toContain("katex-error");
  });

  it("does not turn links or raw HTML into markup", () => {
    const html = renderTex("\\href{javascript:alert(1)}{x} \\htmlId{a}{b}");
    expect(html).not.toMatch(/<a\b|href=|id="a"/);
  });
});
