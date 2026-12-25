"use client";
import CodeMirror, { EditorView } from "@uiw/react-codemirror";
import { cpp } from "@codemirror/lang-cpp";
import { java } from "@codemirror/lang-java";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { sql } from "@codemirror/lang-sql";
import { useMemo } from "react";

const mode = (lang: string) => ({ c: cpp, cpp, java, csharp: java, python, sql, javascript, web: () => javascript({ jsx: true }), go: cpp, rust: cpp, php: javascript } as Record<string, () => ReturnType<typeof cpp>>)[lang]?.() ?? cpp();
const look = EditorView.theme({ "&": { fontSize: "15px", backgroundColor: "#fff" }, ".cm-gutters": { backgroundColor: "#f3f6fc", color: "#56608a", borderRight: "2px solid #eeb3c4" }, ".cm-activeLine": { backgroundColor: "#f3f6fc88" }, ".cm-content": { padding: "12px 0" }, "&.cm-focused": { outline: "none" }, ".cm-scroller": { fontFamily: "ui-monospace, Consolas, Menlo, monospace" } });

export default function Editor({ value, set, lang, height = "26rem", run }: { value: string; set: (v: string) => void; lang: string; height?: string; run?: () => void }) {
  const ext = useMemo(() => [mode(lang), look, EditorView.lineWrapping, EditorView.contentAttributes.of({ "aria-label": "Code editor" })], [lang]);
  return <div className="border-[1.5px] border-[#7584ad] focus-within:border-ink" onKeyDownCapture={e => { if (run && (e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); e.stopPropagation(); run(); } }}>
    <CodeMirror value={value} onChange={set} height={height} extensions={ext} theme="light" indentWithTab={false} basicSetup={{ tabSize: 4 }} /></div>;
}
