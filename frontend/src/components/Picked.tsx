"use client";
import { X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

/** The words that somebody has selected inside a part of the page, for example in the notes. */
export function usePicked(within: string): [string, () => void] {
  const [text, setText] = useState(""), clear = useCallback(() => setText(""), []);
  useEffect(() => { const f = () => { const s = getSelection(), t = s?.toString().replace(/\s+/g, " ").trim() || ""; if (t.length > 2 && s?.anchorNode?.parentElement?.closest(within)) setText(t.slice(0, 600)); }; document.addEventListener("selectionchange", f); return () => document.removeEventListener("selectionchange", f); }, [within]);
  return [text, clear];
}
/** The small bar that offers to explain them. */
export function PickedBar({ text, explain, close, className = "" }: { text: string; explain: () => void; close: () => void; className?: string }) {
  if (!text) return null;
  return <div className={`no-print mx-auto flex w-max max-w-[92%] items-center gap-2 rounded-xl bg-ink-deep p-2 pl-4 text-white shadow-lg ${className}`}><span className="max-w-[16rem] truncate" dir="auto">“{text}”</span><button className="btn btn-warm btn-small" onClick={explain}>Explain</button><button aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-lg hover:bg-white/15" onClick={close}><X aria-hidden size={17} /></button></div>;
}
