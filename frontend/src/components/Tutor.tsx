"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { message } from "@/lib/api";
import { useSession } from "@/lib/session";
import { Markdown } from "./Markdown";

type Turn = { role: "user" | "assistant"; content: string; mode?: "ai" | "notes"; related?: { id: string; title: string }[] };
export function Tutor({ topicId, starters }: { topicId?: string; starters: string[] }) {
  const { user, config } = useSession(), store = "tutor:" + (user?.id || "") + ":" + (topicId || "all"), [turns, setTurns] = useState<Turn[]>([]), [text, setText] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState(""), [lang, setLang] = useState<"en" | "ur">("en");
  const stop = useRef<AbortController | null>(null), end = useRef<HTMLDivElement>(null);
  useEffect(() => { try { setTurns(JSON.parse(sessionStorage.getItem(store) || "[]")); if (localStorage.getItem("tutor-lang") === "ur") setLang("ur"); } catch {} return () => stop.current?.abort(); }, [store]);
  useEffect(() => { if (turns.length && !busy) try { sessionStorage.setItem(store, JSON.stringify(turns.slice(-30))); } catch {} }, [turns, busy, store]);
  const ask = async (q: string) => {
    q = q.trim(); if (!q || busy) return;
    const past = [...turns, { role: "user", content: q } as Turn]; setTurns(past); setText(""); setError(""); setBusy(true);
    const ctl = stop.current = new AbortController(); let answer = "", head: Partial<Turn> | null = null;
    try {
      const r = await fetch("/api/ai/chat", { method: "POST", signal: ctl.signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ topicId, lang, messages: past.map(({ role, content }) => ({ role, content })) }) });
      if (!r.ok || !r.body) throw new Error((await r.json().catch(() => null))?.error || "The tutor is not answering. Try again.");
      const read = r.body.pipeThrough(new TextDecoderStream()).getReader(); let buf = "";
      for (;;) { const { done, value } = await read.read(); if (done) break;
        if (!head) { buf += value; const n = buf.indexOf("\n"); if (n < 0) continue; head = JSON.parse(buf.slice(0, n)); answer = buf.slice(n + 1); } else answer += value;
        setTurns([...past, { role: "assistant", content: answer, ...head }]); end.current?.scrollIntoView({ block: "nearest" }); }
    } catch (e) { if ((e as Error).name !== "AbortError") { setError(message(e)); if (!answer) { setTurns(turns); setText(q); } } } finally { setBusy(false); }
  };
  return <div>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div role="group" aria-label="Answer language" className="flex rounded border-[1.5px] border-ink">{([["en", "English"], ["ur", "Roman Urdu"]] as const).map(([k, n]) => <button key={k} aria-pressed={lang === k} onClick={() => { setLang(k); localStorage.setItem("tutor-lang", k); }} className={`px-3 py-1.5 font-bold ${lang === k ? "bg-ink text-white" : "text-ink"}`}>{n}</button>)}</div>
      {turns.length > 0 && !busy && <button className="link" onClick={() => { setTurns([]); sessionStorage.removeItem(store); }}>Start over</button>}
    </div>
    {config && !config.ai && <p className="mb-4 border-l-4 border-marker bg-white px-4 py-3">The AI is not switched on yet, so the tutor answers from the course notes, in English. An admin can add a free AI key in Admin, Settings.</p>}
    {!turns.length && <div className="mb-5"><p className="mb-2 font-bold">Try asking</p><ul className="grid gap-2">{starters.map(s => <li key={s}><button className="link text-left" onClick={() => ask(s)}>{s}</button></li>)}</ul></div>}
    <div aria-live="polite" className="grid gap-6">{turns.map((t, i) => t.role === "user" ? <p key={i} className="max-w-[60ch] justify-self-end whitespace-pre-wrap rounded-md bg-ink px-4 py-3 text-white">{t.content}</p>
      : <div key={i} className="border-l-[3px] border-[#eeb3c4] pl-4 sm:pl-6"><Markdown>{t.content || "…"}</Markdown>
        {!!t.related?.length && <p className="mt-4">From the notes: {t.related.map((r, j) => <span key={r.id}>{j > 0 && ", "}<Link className="link" href={"/topics/" + r.id}>{r.title}</Link></span>)}</p>}</div>)}
      {busy && turns.at(-1)?.role === "user" && <p className="text-soft">Thinking…</p>}</div>
    <div ref={end} />
    {error && <p role="alert" className="mt-4 font-bold text-[#ad1f47]">{error}</p>}
    <form className="mt-6 flex items-end gap-2" onSubmit={e => { e.preventDefault(); void ask(text); }}>
      <textarea aria-label="Your question" className="input !min-h-[3.25rem]" rows={2} maxLength={6000} value={text} placeholder="Ask anything from your course" onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void ask(text); } }} />
      {busy ? <button type="button" className="btn btn-line" onClick={() => stop.current?.abort()}>Stop</button> : <button className="btn" disabled={!text.trim()}>Ask</button>}
    </form>
  </div>;
}
