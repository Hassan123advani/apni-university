"use client";
import dynamic from "next/dynamic";
import { memo } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

/** Shows `code` inside one line of plain text, such as a quiz option. */
export const Inline = ({ text, math }: { text: string; math?: boolean }) => math && FORMULA.test(formulas(text)) ? <MathText components={inline}>{formulas(text)}</MathText> : <>{text.split(/`([^`]+)`/).map((p, i) => i % 2 ? <code key={i} className="rounded-sm bg-ink/10 px-1">{p}</code> : p)}</>;

const components: Components = {
  table: ({ node: _n, ...p }) => <div className="table-wrap"><table {...p} /></div>,
  a: ({ node: _n, ...p }) => <a {...p} target="_blank" rel="noopener noreferrer" />,
};
const inline: Components = { ...components, p: ({ children }) => <>{children}</> };
const Plain = ({ children }: { children: string }) => <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>{children}</ReactMarkdown>;
const MathText = dynamic(() => import("./MathText"), { ssr: false });
const CODE = /(```[\s\S]*?(?:```|$)|`[^`\n]*`)/, FORMULA = /\$[^$\n]+\$|\$\$[\s\S]+?\$\$/;
/** AI models write formulas as \( \) or \[ \] or $ $. The reader knows the last one. Code stays as it is. */
const formulas = (t: string) => t.split(CODE).map((p, i) => i % 2 ? p : p.replace(/\\\[([\s\S]+?)\\\]/g, (_, x: string) => "\n$$\n" + x.trim() + "\n$$\n").replace(/\\\(([\s\S]+?)\\\)/g, (_, x: string) => "$" + x.trim() + "$")).join("");
const has = (t: string) => t.split(CODE).some((p, i) => !(i % 2) && FORMULA.test(p));
/** Urdu and Sindhi run from right to left and need their own letters. */
export const isRtl = (t: string) => { const a = (t.match(/[\u0600-\u06ff]/g) || []).length; return a > 12 && a > (t.replace(/\$[^$]*\$|`[^`]*`/g, "").match(/[a-z]/gi) || []).length; };

/** `math`: the text comes from an AI, which writes formulas in LaTeX. Our own notes use plain signs, so a dollar there is only a dollar. */
export const Markdown = memo(function Markdown({ children, small, math }: { children: string; small?: boolean; math?: boolean }) {
  const text = math ? formulas(children) : children, rtl = isRtl(text);
  return <div dir={rtl ? "rtl" : undefined} lang={rtl ? /[ٻڀٺٽٿڄڃڇڍڌڏڊڙڦڪڳڱڻ]/.test(text) ? "sd" : "ur" : undefined} className={"prose-notes" + (small ? " prose-small" : "")}>{math && has(text) ? <MathText components={components}>{text}</MathText> : <Plain>{text}</Plain>}</div>;
});
