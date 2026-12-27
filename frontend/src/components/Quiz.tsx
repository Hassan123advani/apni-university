"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, message, when } from "@/lib/api";
import { useSession } from "@/lib/session";
import { Inline } from "./Markdown";

export type Paper = { id: string; label: string; endsAt: string | null; items: { q: string; options: string[]; ai?: boolean }[] };
export type Result = { score: number; total: number; percent: number; gain?: number; strikes?: number; label?: string; workId?: string; showAt?: string; review: { q: string; options: string[]; answer: number; why: string; chosen: number | null; topicId: string | null; ai?: boolean }[] };
const letters = "ABCDEF";

/** Questions that an AI wrote (`ai`) may have formulas in LaTeX. */
export function Questions({ list, answers, set, review }: { list: { q: string; options: string[]; ai?: boolean }[]; answers: (number | null)[]; set?: (i: number, j: number) => void; review?: Result["review"] }) {
  return <ol className="sheet mt-3">{list.map((item, i) => { const r = review?.[i]; return <li key={i} className="border-b border-rule px-4 py-6 last:border-0 sm:px-7"><fieldset disabled={!!r}>
    <legend className="mb-3 max-w-[68ch] whitespace-pre-wrap text-lg font-bold">{i + 1}. <Inline math={item.ai} text={item.q} /></legend>
    <div className="grid gap-2">{item.options.map((o, j) => {
      const picked = r ? r.chosen === j : answers[i] === j, right = r?.answer === j;
      return <label key={j} className={`flex gap-3 rounded-xl border-[1.5px] px-4 py-3 ${right ? "border-good bg-[#e3f5ee]" : r && picked ? "border-margin bg-[#fdeaf0]" : picked ? "border-ink bg-[#e9eefd]" : "border-[#c3cbe0]"} ${r ? "" : "cursor-pointer hover:border-ink"}`}>
        <input type="radio" name={"q" + i} className="mt-1 size-4 shrink-0 accent-ink" checked={picked} onChange={() => set?.(i, j)} />
        <span><span className="font-bold">{letters[j]}.</span> <Inline math={item.ai} text={o} />{right && <strong className="text-good"> (correct)</strong>}{r && picked && !right && <strong className="text-margin"> (your answer)</strong>}</span></label>; })}</div></fieldset>
    {r && <p className="mt-3 max-w-[68ch]">{r.chosen === null && <strong>You skipped this one. </strong>}<Inline math={item.ai} text={r.why} /> {r.chosen !== r.answer && r.topicId && <Link className="link" href={"/topics/" + r.topicId}>Read the topic again</Link>}</p>}
  </li>; })}</ol>;
}
/** In a quiz of a class nobody sees the right answers before the last day, or the first one could pass them on. */
export const Later = ({ at }: { at: string }) => <p className="sheet mt-3 px-5 py-5">You can see your answers and the right ones after {when(at)}, when everybody has finished.</p>;
export const AI_NOTE = "These questions were written by AI. It can make mistakes, so check with the notes if an answer looks wrong.";

export function Quiz({ setup, exit, path }: { setup: { topicId?: string; subjectId?: string; count: number; timed?: boolean; minutes?: number; mistakes?: boolean; weak?: boolean; ai?: boolean; level?: string; focus?: string; lang?: string; page?: { title: string; text: string; image?: string } }; exit: () => void; /** a quiz of a class: its own address, and only one try */ path?: string }) {
  const { refresh } = useSession(), [paper, setPaper] = useState<Paper | null>(null), [answers, setAnswers] = useState<(number | null)[]>([]), [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState(""), [busy, setBusy] = useState(false), [left, setLeft] = useState<number | null>(null), top = useRef<HTMLDivElement>(null), sent = useRef(false), latest = useRef(answers), [round, setRound] = useState(0);
  latest.current = answers;
  const key = JSON.stringify(setup);
  useEffect(() => {
    let on = true; setPaper(null); setResult(null); setError(""); sent.current = false;
    const t = setTimeout(() => api<Paper>(path || (JSON.parse(key).ai ? "/quizzes/ai" : "/quizzes"), { body: JSON.parse(key) }).then(p => { if (on) { setPaper(p); setAnswers(p.items.map(() => null)); } }, e => { if (on) setError(message(e)); }), 0);
    return () => { on = false; clearTimeout(t); };
  }, [key, round, path]);
  const submit = useCallback(async () => {
    if (!paper || sent.current) return; sent.current = true; setBusy(true); setError("");
    try { setResult(await api<Result>(`/quizzes/${paper.id}/submit`, { body: { answers: latest.current } })); top.current?.scrollIntoView({ block: "start" }); void refresh(); }
    catch (e) { sent.current = false; setError(message(e)); } finally { setBusy(false); }
  }, [paper, refresh]);
  useEffect(() => {
    if (!paper?.endsAt || result) return;
    const f = () => { const s = Math.max(0, Math.round((+new Date(paper.endsAt!) - Date.now()) / 1000)); setLeft(s); if (s === 0) void submit(); };
    f(); const t = setInterval(f, 1000); return () => clearInterval(t);
  }, [paper, result, submit]);

  if (!paper) return error ? <p role="alert" className="py-6">{error} <button className="link" onClick={exit}>Go back</button></p> : <p role="status" className="py-6 text-soft">{setup.ai ? "The AI is writing new questions for you. This can take up to a minute…" : "Preparing your paper…"}</p>;
  const done = answers.filter(a => a !== null).length;
  const list = result ? result.review : paper.items;
  return <div ref={top} className="scroll-mt-20">
    <div className="sticky top-[var(--bar,3.8rem)] z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rule bg-white px-4 py-3 shadow-sm sm:px-6">
      {result ? <p className="text-lg"><strong className="text-ink">{result.score} out of {result.total}</strong> ({result.percent}%){!!result.gain && <span className="ml-2 font-bold text-good">+{result.gain} points</span>}</p> : <p className="font-bold text-ink">{paper.label}: {done} of {paper.items.length} answered</p>}
      <div className="flex items-center gap-3">{!result && left !== null && <span role="timer" className={`text-lg font-bold tabular-nums ${left < 60 ? "text-margin" : "text-ink"}`}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span>}
        {result && !path && <button className="btn btn-small" onClick={() => setRound(r => r + 1)}>New quiz</button>}<button className="btn btn-line btn-small" onClick={() => { if (result || !done || confirm(path ? "Leave this quiz? Your answers are not saved, and the clock goes on." : "Leave this quiz? Your answers will be lost.")) exit(); }}>{result ? "Finish" : "Leave"}</button></div>
    </div>
    {setup.ai && <p className="mt-3 rounded-xl bg-[#fff1d9] px-4 py-2.5 sm:px-6">{AI_NOTE}</p>}
    {result?.showAt ? <Later at={result.showAt} /> : <Questions list={list} answers={answers} set={(i, j) => setAnswers(a => a.map((x, k) => k === i ? j : x))} review={result?.review} />}
    {error && <p role="alert" className="mt-4 font-bold text-[#b3233f]">{error}</p>}
    {!result && <div className="mt-5"><button className="btn" disabled={busy} onClick={() => { if (done === paper.items.length || confirm(`${paper.items.length - done} questions are empty. Submit anyway?`)) void submit(); }}>{busy ? "Checking…" : "Submit answers"}</button></div>}
  </div>;
}
