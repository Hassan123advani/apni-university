"use client";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { TriangleAlert } from "lucide-react";
import { api, message, plural, useApi } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { Subject, TopicRow } from "@/lib/types";
import { AiKey, type Mine } from "@/components/AiKey";
import { AI_NOTE, Questions, type Paper, type Result } from "@/components/Quiz";
import { Field, Loading, PageHead, Private, Problem } from "@/components/ui";

type Exam = Paper & { ai: boolean; strikes: number };
const full = async () => { try { await document.documentElement.requestFullscreen?.(); } catch { /* phones may not allow it */ } };
const leaveFull = () => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); };
const saved = (id: string) => "exam:" + id;

export function ExamView() { return <Private why="Log in to sit an exam."><ExamIn /></Private>; }
function ExamIn() {
  const open = useApi<{ exam: Exam | null }>("/exam"), [paper, setPaper] = useState<Exam | null>(null), [result, setResult] = useState<Result | null>(null);
  const finish = (r: Result) => { setPaper(null); setResult(r); void open.reload(); scrollTo({ top: 0 }); };
  if (paper) return <Room paper={paper} done={finish} />;
  if (result) return <><PageHead title={`${result.score} out of ${result.total}`} action={<button className="btn" onClick={() => setResult(null)}>New exam</button>}>{result.label}, {result.percent}%. {result.strikes ? `You left the exam ${plural(result.strikes, "time")}.` : "You never left the exam page. Well done."}{!!result.gain && ` +${result.gain} points.`}</PageHead><Questions list={result.review} answers={[]} review={result.review} /></>;
  if (open.loading) return <Loading />; if (!open.data) return open.error ? <Problem error={open.error} retry={open.reload} /> : null;
  const old = open.data.exam;
  if (old) return <section className="sheet max-w-xl p-6 sm:p-8"><h1>Your exam is still open</h1><p className="mt-3 text-lg">{old.label}, {plural(old.items.length, "question")}. The clock is running. Notes, search and the tutor stay closed until you submit.</p><button className="btn mt-5" onClick={() => { void full(); setPaper(old); }}>Go back to the exam</button></section>;
  return <Setup start={setPaper} />;
}

function Setup({ start }: { start: (p: Exam) => void }) {
  const { user, config } = useSession(), wanted = useSearchParams().get("subject") || "", { data, error, loading, reload } = useApi<{ subjects: Subject[] }>("/subjects");
  const [ai, setAi] = useState(true), [subject, setSubject] = useState(wanted), [topic, setTopic] = useState(""), [count, setCount] = useState(20), [minutes, setMinutes] = useState(30), [level, setLevel] = useState("hard"), [mine, setMine] = useState<Mine | null>(null), [busy, setBusy] = useState(false), [bad, setBad] = useState("");
  const chosen = subject || data?.subjects.find(s => s.semester === user!.semester)?._id || data?.subjects[0]?._id || "", weak = chosen === "weak", detail = useApi<{ topics: TopicRow[] }>(chosen && !weak ? "/subjects/" + chosen : null);
  if (loading) return <Loading />; if (!data) return error ? <Problem error={error} retry={reload} /> : null;
  const ready = !ai || !!mine || !!config?.ai;
  const begin = async () => {
    setBusy(true); setBad(""); void full();
    try { start(await api<Exam>(ai ? "/quizzes/ai" : "/quizzes", { body: { ...(weak ? { weak: true } : topic ? { topicId: topic } : { subjectId: chosen }), count, minutes, exam: true, ...(ai && { level }) } })); }
    catch (e) { leaveFull(); setBad(message(e)); setBusy(false); }
  };
  return <><header className="on-dark sheet mb-7 grid !border-0 !bg-ink-deep text-white sm:grid-cols-[1fr_20rem]"><div className="p-6 sm:p-8"><h1 className="!text-white">Exams</h1><p className="mt-3 max-w-[52ch] text-lg text-[#d5ddf5]">Test yourself like in the exam hall: a clock, no notes and no help until you submit.</p></div><div className="shot max-sm:hidden"><Image src="/img/exam.webp" alt="" width={720} height={405} sizes="20rem" className="absolute inset-0" /></div></header>
    <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]"><div>
      {ai && <AiKey mine={mine} setMine={setMine} siteAi={!!config?.ai} startOpen />}
      <form className="sheet grid gap-5 p-5 sm:grid-cols-2 sm:p-7" onSubmit={e => { e.preventDefault(); void begin(); }}>
        <Field label="Who writes the paper?">{id => <select id={id} className="input" value={ai ? "ai" : "bank"} onChange={e => setAi(e.target.value === "ai")}><option value="ai">AI, new questions every time</option><option value="bank">Our question bank</option></select>}</Field>
        <Field label="Level">{id => <select id={id} className="input" disabled={!ai} value={level} onChange={e => setLevel(e.target.value)}><option value="hard">Hard, like a final exam</option><option value="medium">Medium, like a mid-term</option><option value="mixed">Mixed</option></select>}</Field>
        <Field label="Subject">{id => <select id={id} className="input" value={chosen} onChange={e => { setSubject(e.target.value); setTopic(""); }}><option value="weak">My weak topics (chosen for you)</option>{data.subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}</select>}</Field>
        <Field label="Topic">{id => <select id={id} className="input" disabled={weak} value={topic} onChange={e => setTopic(e.target.value)}><option value="">The whole subject</option>{detail.data?.topics.map(t => <option key={t._id} value={t._id}>{t.title}</option>)}</select>}</Field>
        <Field label="Number of questions">{id => <select id={id} className="input" value={count} onChange={e => setCount(+e.target.value)}>{[10, 15, 20, 30].map(n => <option key={n} value={n}>Up to {n}</option>)}</select>}</Field>
        <Field label="Time">{id => <select id={id} className="input" value={minutes} onChange={e => setMinutes(+e.target.value)}>{[10, 15, 20, 30, 45, 60, 90].map(n => <option key={n} value={n}>{n} minutes</option>)}</select>}</Field>
        <div className="sm:col-span-2">{bad && <p role="alert" className="mb-3 font-bold text-[#b3233f]">{bad}</p>}<button className="btn" disabled={busy || !ready}>{busy ? ai ? "The AI is writing your paper…" : "Preparing your paper…" : "Start the exam"}</button>{!ready && <p className="mt-2 text-soft">Connect your free AI key above, or choose our question bank.</p>}</div></form></div>
      <section><h2 className="mb-3">Rules of the exam</h2><ul className="grid list-disc gap-2.5 pl-5"><li>The exam opens in full screen and the clock starts at once.</li><li>Changing the tab, opening another window or leaving full screen gives a warning.</li><li>At the third warning the exam is submitted by itself.</li><li>Copy, paste and right-click do not work.</li><li>Notes, search, chat, the compiler and the AI tutor are closed on your account.</li></ul><p className="mt-4 text-soft">A website cannot see a second phone. Be honest with yourself, so the score means something.</p></section></div></>;
}

const REASONS = { tab: "You opened another tab or app.", window: "You clicked outside the exam window.", fullscreen: "You left full screen.", copy: "" };
function Room({ paper, done }: { paper: Exam; done: (r: Result) => void }) {
  const { toast, refresh } = useSession(), [answers, setAnswers] = useState<(number | null)[]>(() => { try { const a = JSON.parse(localStorage.getItem(saved(paper.id)) || "null"); if (Array.isArray(a) && a.length === paper.items.length) return a; } catch {} return paper.items.map(() => null); });
  const [left, setLeft] = useState(0), [warn, setWarn] = useState<{ text: string; n: number; max: number } | null>(null), [ask, setAsk] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const latest = useRef(answers), sent = useRef(false), last = useRef(0), box = useRef<HTMLDivElement>(null); latest.current = answers;
  useEffect(() => { try { localStorage.setItem(saved(paper.id), JSON.stringify(answers)); } catch {} }, [answers, paper.id]);
  const submit = useCallback(async (why = "") => {
    if (sent.current) return; sent.current = true; setBusy(true); setError("");
    try { const r = await api<Result>(`/quizzes/${paper.id}/submit`, { body: { answers: latest.current } }); try { localStorage.removeItem(saved(paper.id)); } catch {} leaveFull(); if (why) toast(why, true); void refresh(); done(r); }
    catch (e) { sent.current = false; setError(message(e)); setBusy(false); }
  }, [paper.id, done, refresh, toast]);
  const submitRef = useRef(submit); submitRef.current = submit;
  useEffect(() => {
    const f = () => { const s = Math.max(0, Math.round((+new Date(paper.endsAt!) - Date.now()) / 1000)); setLeft(s); if (s === 0) void submitRef.current("Time is over. Your exam was submitted."); };
    f(); const t = setInterval(f, 1000); return () => clearInterval(t);
  }, [paper.endsAt]);
  useEffect(() => {
    const strike = async (why: keyof typeof REASONS) => {
      if (sent.current || Date.now() - last.current < 2500) return; last.current = Date.now();
      setWarn({ text: REASONS[why], n: 0, max: 3 });
      try { const r = await api<{ strikes: number; max: number; closed: boolean }>(`/quizzes/${paper.id}/strike`, { body: { why } }); if (r.closed) return void submitRef.current("Third warning. Your exam was submitted."); setWarn({ text: REASONS[why], n: r.strikes, max: r.max }); } catch { /* the warning stays on screen */ }
    };
    const hide = () => { if (document.hidden) void strike("tab"); }, blur = () => setTimeout(() => { if (!document.hidden && !document.hasFocus()) void strike("window"); }, 150);
    let was = !!document.fullscreenElement; const screen = () => { const now = !!document.fullscreenElement; if (was && !now) void strike("fullscreen"); was = now; };
    const stop = (e: Event) => { e.preventDefault(); toast("Copy, paste and right-click are off during the exam", true); };
    const keys = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && ["c", "x", "v", "p", "s", "f", "u"].includes(e.key.toLowerCase())) stop(e); };
    const leave = (e: BeforeUnloadEvent) => e.preventDefault(), stops = ["copy", "cut", "paste", "contextmenu"] as const;
    document.addEventListener("visibilitychange", hide); addEventListener("blur", blur); document.addEventListener("fullscreenchange", screen); addEventListener("keydown", keys); addEventListener("beforeunload", leave); stops.forEach(x => document.addEventListener(x, stop));
    const page = document.body.style.overflow; document.body.style.overflow = "hidden"; box.current?.focus();
    return () => { document.removeEventListener("visibilitychange", hide); removeEventListener("blur", blur); document.removeEventListener("fullscreenchange", screen); removeEventListener("keydown", keys); removeEventListener("beforeunload", leave); stops.forEach(x => document.removeEventListener(x, stop)); document.body.style.overflow = page; };
  }, [paper.id, toast]);
  const n = answers.filter(a => a !== null).length, empty = paper.items.length - n, block = !!warn || ask;
  return <div ref={box} tabIndex={-1} role="region" aria-label="Exam" className="fixed inset-0 z-40 select-none overflow-y-auto bg-desk outline-none">
    <div inert={block || undefined}>
      <header className="on-dark sticky top-0 z-10 bg-ink-deep text-white"><div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3 sm:px-8"><div><p className="font-head text-lg font-bold">{paper.label}</p><p className="text-[#c3cdee]">{n} of {paper.items.length} answered</p></div><p role="timer" className={`font-head text-3xl font-bold tabular-nums ${left < 60 ? "text-marker" : ""}`}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</p></div></header>
      <main className="mx-auto max-w-4xl px-4 pb-16 pt-5 sm:px-8">{paper.ai && <p className="rounded-xl bg-[#fff1d9] px-4 py-2.5">{AI_NOTE}</p>}<Questions list={paper.items} answers={answers} set={(i, j) => setAnswers(a => a.map((x, k) => k === i ? j : x))} />
        {error && <p role="alert" className="mt-4 font-bold text-[#b3233f]">{error}</p>}<button className="btn mt-6" disabled={busy} onClick={() => setAsk(true)}>{busy ? "Checking…" : "Submit exam"}</button></main></div>
    {block && <div role="alertdialog" aria-modal="true" aria-labelledby="exam-box" className="fixed inset-0 z-20 grid place-items-center bg-ink-deep/85 p-4"><div className="w-full max-w-md rounded-2xl bg-white p-6 sm:p-8">
      {warn ? <><TriangleAlert aria-hidden size={40} className="text-margin" /><h2 id="exam-box" className="mt-3">{warn.n ? `Warning ${warn.n} of ${warn.max}` : "Warning"}</h2><p className="mt-2 text-lg">{warn.text} {warn.n === warn.max - 1 ? "One more time and your exam is submitted." : `At warning ${warn.max} your exam is submitted.`}</p><button autoFocus className="btn mt-5" onClick={() => { void full(); setWarn(null); }}>Go back to the exam</button></>
        : <><h2 id="exam-box">Submit your exam?</h2><p className="mt-2 text-lg">{empty ? `${plural(empty, "question")} without an answer.` : "You answered every question."} You cannot change anything after this.</p><div className="mt-5 flex flex-wrap gap-3"><button autoFocus className="btn" disabled={busy} onClick={() => { setAsk(false); void submit(); }}>Submit exam</button><button className="btn btn-line" onClick={() => setAsk(false)}>Keep working</button></div></>}</div></div>}
  </div>;
}
