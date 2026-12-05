import { describe, expect, it } from "vitest";
import { renderTex } from "./tex";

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
