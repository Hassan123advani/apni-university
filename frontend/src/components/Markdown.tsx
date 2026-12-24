"use client";
import { memo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/** Shows `code` inside one line of plain text, such as a quiz option. */
export const Inline = ({ text }: { text: string }) => <>{text.split(/`([^`]+)`/).map((p, i) => i % 2 ? <code key={i} className="rounded-sm bg-ink/10 px-1">{p}</code> : p)}</>;

export const Markdown = memo(function Markdown({ children, small }: { children: string; small?: boolean }) {
  return <div className={"prose-notes" + (small ? " prose-small" : "")}><ReactMarkdown remarkPlugins={[remarkGfm]} components={{
    table: ({ node: _n, ...p }) => <div className="table-wrap"><table {...p} /></div>,
    a: ({ node: _n, ...p }) => <a {...p} target="_blank" rel="noopener noreferrer" />,
  }}>{children}</ReactMarkdown></div>;
});
