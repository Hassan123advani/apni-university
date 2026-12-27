"use client";
import "katex/dist/katex.min.css";
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

/** Markdown with formulas. KaTeX is big, so this part is loaded only when a text has a formula in it. */
export default function MathText({ children, components }: { children: string; components: Components }) {
  return <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false, errorColor: "inherit" }]]} components={components}>{children}</ReactMarkdown>;
}
