"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ChevronDown, Mic } from "lucide-react";
import { programs, courseHome } from "@/lib/programmes";
import catalog from "@/data/catalog.json";
import { plural } from "@/lib/api";
import { useSession } from "@/lib/session";
import { className, FAMILIES, FAMILY_IDS, KEY_NAMES, readTrack, TRACKS, type Family } from "@/lib/study";

import { clock, LESSONS } from "@/lib/topics";
import { LessonPlayer } from "./lesson/LessonPlayer";

export function LandingActions({ small }: { small?: boolean }) {
  const { user } = useSession();
  if (user) return <Link href="/dashboard" className={small ? "btn btn-line btn-small" : "btn btn-warm"}>{small ? "Dashboard" : "Open my dashboard"}</Link>;
  return small ? <div className="flex gap-3"><Link href="/login" className="btn btn-line btn-small">Log in</Link><Link href="/signup" className="btn btn-small max-sm:!hidden">Join free</Link></div>
    : <div className="flex flex-wrap gap-3"><Link href="/signup" className="btn btn-warm">Create free account</Link><a href="#classes" className="btn btn-ghost">Look around first</a></div>;
}
export function ProgrammePicker() {
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  return <div className="relative flex rounded-xl bg-ink text-white shadow-lg shadow-blue-900/15"
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
    onKeyDown={e => { if (e.key === "Escape") { setOpen(false); e.currentTarget.querySelector("button")?.focus(); } }}>
    <Link href="/subjects" className="inline-flex min-h-12 items-center rounded-l-xl pl-3 pr-2 text-sm font-bold hover:bg-blue-800 sm:px-5 sm:text-base">BSCS Courses</Link>
    <button type="button" aria-expanded={open} aria-controls="programme-links" aria-label="More programmes" onClick={() => setOpen(!open)} className="grid min-h-12 w-11 place-items-center rounded-r-xl border-l border-white/30 hover:bg-blue-800">
      <ChevronDown size={18} className={open ? "rotate-180" : ""} />
    </button>
    <div id="programme-links" hidden={!open} className="absolute left-0 top-full z-30 mt-2 w-64 overflow-hidden rounded-2xl border border-rule bg-white p-1.5 text-ink-deep shadow-xl">
      {programs.map(p => <Link key={p.id} href={courseHome(p.id, p.id === "bscs" && user?.semester ? user.semester : 1)} className="block rounded-xl px-3 py-2 hover:bg-desk">
        <strong className="block">{p.short} Courses</strong><span className="text-sm text-soft">{p.title}</span>
      </Link>)}
    </div>
  </div>;
}

const chip = (on: boolean) => `min-h-11 shrink-0 rounded-full border-[1.5px] px-4 font-bold ${on ? "border-ink bg-ink text-white" : "border-[#8590ae] bg-white text-text hover:border-ink"}`;
function SubjectShelf() {
  const { user } = useSession();
  return <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{programs.map(p => <li key={p.id}>
    <Link className="sheet group flex h-full flex-col p-5 transition hover:border-ink hover:shadow-md" href={courseHome(p.id, p.id === "bscs" && user?.semester ? user.semester : 1)}>
      <span className="flex items-center justify-between text-sm font-bold text-ink">{p.short} Courses<ArrowRight size={18} /></span>
      <strong className="mb-5 mt-2 block font-head text-xl leading-tight text-ink-deep group-hover:text-ink">{p.title}</strong>
      <span className="mt-auto text-sm text-soft">{p.semesters} semesters · {p.credits} credits</span>
    </Link></li>)}</ul>;
}
type Level = "school" | "college" | "university";
/** The front door: school, college or university, then the board, then the class. `books` says how many textbooks each class has. */
export function ClassChooser({ books }: { books: Record<string, number> }) {
  const { track, user } = useSession(), [level, setLevel] = useState<Level>("university"), [family, setFamily] = useState<Family>("sindh");
  useEffect(() => { const t = readTrack(track); if (t) { setFamily(t.family); setLevel(t.grade > 10 ? "college" : "school"); } else if (user) setLevel("university"); }, [track, user]);
  const all = [...new Set([...Object.keys(TRACKS), ...Object.keys(books)])].map(readTrack).filter(t => t?.family === family && (level === "college") === t.grade > 10).map(t => t!.grade).sort((a, b) => a - b), big = all.filter(g => TRACKS[`${family}-${g}`]), little = all.filter(g => !TRACKS[`${family}-${g}`]);
  return <div className="mt-6"><div role="tablist" aria-label="Where you study" className="grid max-w-xl grid-cols-3 rounded-2xl bg-[#e6ebfd] p-1.5">{(["school", "college", "university"] as const).map(l => <button key={l} role="tab" aria-selected={level === l} onClick={() => setLevel(l)} className={`min-h-12 rounded-xl font-head text-base font-bold capitalize sm:text-lg ${level === l ? "bg-ink text-white" : "text-ink-deep hover:bg-white/70"}`}>{l}</button>)}</div>
    <div className="mt-6">{level === "university" ? <SubjectShelf /> : <>
      <div role="group" aria-label="Board" className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] sm:flex-wrap">{FAMILY_IDS.map(f => <button key={f} aria-pressed={family === f} onClick={() => setFamily(f)} className={chip(family === f)}>{FAMILIES[f].name}</button>)}</div>
      <ul className="mt-5 grid gap-5 md:grid-cols-2">{big.map(g => { const t = `${family}-${g}`, keys = TRACKS[t]; return <li key={g}><Link href={"/classes/" + t} className="group sheet flex h-full flex-col p-6 transition-shadow hover:shadow-[0_10px_30px_-12px_rgb(12_21_51/.35)] sm:p-7"><span className="flex items-center justify-between gap-4"><strong className="font-head text-3xl font-extrabold text-ink-deep group-hover:text-ink">{className(family, g)}</strong><ArrowRight aria-hidden size={26} className="text-ink" /></span>
        <span className="mt-3 text-lg">{keys.map(([k]) => KEY_NAMES[k]).join(", ")}</span><span className="mt-auto pt-4 text-soft">{plural(keys.reduce((a, [, n]) => a + n, 0), "chapter")}{books[t] ? `, ${plural(books[t], "official book")}` : ""}</span></Link></li>; })}</ul>
      {little.length > 0 && <><h3 className="mt-8">Official books for the younger classes</h3><ul className="mt-3 flex flex-wrap gap-2">{little.map(g => <li key={g}><Link href={`/classes/${family}-${g}`} className="flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-[#8590ae] bg-white px-4 font-bold hover:border-ink hover:text-ink">{className(family, g)}<span className="font-normal text-soft">{plural(books[`${family}-${g}`], "book")}</span></Link></li>)}</ul></>}</>}</div></div>;
}
type Order = { say: string; rtl?: boolean; mark: number | null; answer: React.ReactNode };
const ORDERS: Order[] = [
  { say: "Page 45", mark: null, answer: <p><strong>Page 45 is open.</strong> It has the exercise of chapter 2.</p> },
  { say: "Question 5 solve karo", mark: 5, answer: <><p><strong>Given:</strong> u = 0, v = 20 m/s, t = 5 s</p><p><strong>To find:</strong> a</p><p><strong>Formula:</strong> a = (v − u) ÷ t</p><p><strong>Working:</strong> a = (20 − 0) ÷ 5</p><p><strong>Answer:</strong> a = 4 m/s²</p></> },
  { say: "اردو میں سمجھاؤ", rtl: true, mark: 5, answer: <p dir="rtl" lang="ur" className="font-urdu text-[1.0625rem] leading-[2.3]">گاڑی پہلے رکی ہوئی تھی۔ پانچ سیکنڈ میں اس کی رفتار 20 میٹر فی سیکنڈ ہو گئی۔ یعنی ہر سیکنڈ میں رفتار 4 میٹر فی سیکنڈ بڑھی۔ اسی بڑھنے کو اسراع (acceleration) کہتے ہیں۔</p> },
  { say: "Give me only a hint", mark: 6, answer: <p>The ball stops for a moment at the highest point. So what is <strong>v</strong> there? Write it down first, then choose the formula without t.</p> },
];
const EXERCISE: [number, string][] = [[4, "What is the difference between speed and velocity?"], [5, "A car starts from rest. After 5 seconds its speed is 20 m/s. Find its acceleration."], [6, "A ball is thrown upwards at 15 m/s. How high does it go?"]];
/** Shows what the book reader does. It appears only when the reader is switched on. The page on the left is our own and not from a board's book. */
export function SampleBook({ books }: { books: number }) {
  const { config } = useSession(), [n, setN] = useState(1), o = ORDERS[n]; if (!config?.reader) return null;
  return <section className="bg-[#d5dcec]"><div className="mx-auto grid max-w-7xl gap-x-12 gap-y-9 px-4 py-16 sm:px-8 lg:grid-cols-[4fr_7fr] lg:items-center"><div><h2 className="!text-3xl sm:!text-4xl">Your textbook, with a teacher beside it</h2><p className="mt-4 max-w-[46ch] text-lg">{books} official books. Say a page or a question, or draw a box around it. The AI opens it, explains it in Urdu, Sindhi or English, and solves it step by step.</p>
      <p className="mt-6 font-bold">Try it here</p><div role="group" aria-label="What the student says" className="mt-2.5 flex flex-wrap gap-2.5">{ORDERS.map((x, i) => <button key={x.say} aria-pressed={n === i} onClick={() => setN(i)} dir={x.rtl ? "rtl" : undefined} lang={x.rtl ? "ur" : undefined} className={`inline-flex min-h-11 items-center gap-2 rounded-full border-[1.5px] px-4 font-bold ${x.rtl ? "font-urdu leading-[2]" : ""} ${n === i ? "border-ink bg-ink text-white" : "border-[#8590ae] bg-white hover:border-ink"}`}><Mic aria-hidden size={17} />{x.say}</button>)}</div><p className="mt-7"><Link className="btn" href="/books">Open a textbook</Link></p></div>
    <div className="grid overflow-hidden rounded-2xl bg-white shadow-[0_30px_70px_-35px_rgb(12_21_51/.6)] sm:grid-cols-[1.15fr_1fr]"><div aria-hidden className="flex min-h-80 flex-col border-rule px-6 py-7 max-sm:border-b sm:border-r sm:px-8"><p className="font-head text-xl font-extrabold text-ink-deep">Exercise 2</p><ol className="mt-4 grid gap-2.5">{EXERCISE.map(([k, q]) => <li key={k} className={`flex gap-3 rounded-lg border-2 px-3 py-2 transition-colors ${o.mark === k ? "border-marker bg-[#fff3dc]" : "border-transparent"}`}><strong>{k}.</strong>{q}</li>)}</ol><p className="mt-auto pt-8 text-center font-bold text-soft">45</p></div>
      <div aria-live="polite" className="flex flex-col gap-4 bg-[#fafbfe] px-5 py-6 sm:min-h-[23rem]"><p dir={o.rtl ? "rtl" : undefined} lang={o.rtl ? "ur" : undefined} className={`w-fit max-w-full self-end rounded-xl bg-ink px-4 py-2 text-white ${o.rtl ? "font-urdu leading-[2]" : ""}`}>{o.say}</p><div className="grid gap-1.5 border-l-[3px] border-marker pl-4">{o.answer}</div></div></div></div></section>;
}
const OPTIONS = ["Mutual exclusion", "Hold and wait", "Preemption", "Circular wait"], ANSWER = 2;
export function SampleQuestion() {
  const [pick, setPick] = useState<number | null>(null);
  return <div className="sheet p-5 shadow-[0_24px_60px_-30px_rgb(12_21_51/.45)] sm:p-8"><p className="mb-2 text-soft">Try one from Operating Systems</p><p id="sample" className="font-head text-xl font-bold text-ink-deep">Which of these is not a condition for deadlock?</p>
    <div role="group" aria-labelledby="sample" className="mt-4 grid gap-2">{OPTIONS.map((o, i) => <button key={o} aria-pressed={pick === i} onClick={() => setPick(i)} className={`rounded-xl border-[1.5px] px-4 py-3 text-left font-bold ${pick === i ? i === ANSWER ? "border-good bg-[#e3f5ee]" : "border-margin bg-[#fdeaf0]" : "border-[#c3cbe0] hover:border-ink"}`}>{"ABCD"[i]}. {o}</button>)}</div>
    <p aria-live="polite" className="mt-4 min-h-[4.5rem]">{pick === null ? "Choose an answer." : pick === ANSWER ? <><strong className="text-good">Correct.</strong> Deadlock needs “no preemption”. If the system can take a resource back, the deadlock breaks.</> : <><strong className="text-margin">Not this one.</strong> {OPTIONS[pick]} is one of the four conditions that must all be true for a deadlock. <Link href="/topics/os.deadlocks" className="link">Read deadlocks</Link></>}</p></div>;
}
const TRY = ["dsa.stacks-and-queues", "pf.loops", "ml.learning-types-and-the-workflow", "os.deadlocks", "web.html-and-css", "calculus.derivatives-and-their-rules"].filter(id => LESSONS[id]).slice(0, 4);
/** Visitors can watch a few lessons on the first page, without an account. */
export function SampleLesson() {
  const [pick, setPick] = useState(TRY[0]), topics = catalog.reduce((a, s) => a + s.topics, 0), n = Object.keys(LESSONS).length;
  if (!pick) return null;
  return <section className="mx-auto grid max-w-7xl gap-x-12 gap-y-8 px-4 py-16 sm:px-8 lg:grid-cols-[4fr_7fr] lg:items-center"><div><h2 className="!text-3xl sm:!text-4xl">See it, hear it, understand it</h2>
    <p className="mt-3 max-w-[46ch] text-lg text-soft">{n >= topics ? `All ${n} topics of the BSCS degree have` : `${n} topics of the BSCS degree already have`} a short 3D lesson with a voice in Urdu and English. You can change the language at any moment.</p>
    <div role="group" aria-label="Choose a lesson" className="mt-6 grid gap-2">{TRY.map(id => <button key={id} aria-pressed={pick === id} onClick={() => setPick(id)} className={`flex min-h-12 items-center justify-between gap-4 rounded-xl border-[1.5px] px-4 py-2.5 text-left font-bold ${pick === id ? "border-ink bg-[#eef2ff] text-ink" : "border-[#c3cbe0] hover:border-ink"}`}><span>{LESSONS[id][0]}</span><span className="tabular-nums text-soft">{clock(LESSONS[id][1])}</span></button>)}</div>
    <p className="mt-5"><Link href="/videos" className="link font-bold">See all video lessons</Link></p></div>
    <LessonPlayer key={pick} id={pick} title={LESSONS[pick][0]} poster={`/img/topics/${pick}.webp`} onEnd={<Link className="btn btn-warm" href={"/topics/" + pick}>Notes and quiz of this topic</Link>} /></section>;
}
