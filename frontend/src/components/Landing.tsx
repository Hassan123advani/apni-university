"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import catalog from "@/data/catalog.json";
import { plural } from "@/lib/api";
import { useSession } from "@/lib/session";
import { className, FAMILIES, FAMILY_IDS, KEY_NAMES, readTrack, TRACKS, type Family } from "@/lib/study";
import { SubjectCard } from "./SubjectCard";
import { clock, LESSONS } from "@/lib/topics";
import { LessonPlayer } from "./lesson/LessonPlayer";

export function LandingActions({ small }: { small?: boolean }) {
  const { user } = useSession();
  if (user) return <Link href="/dashboard" className={small ? "btn btn-ghost btn-small" : "btn btn-warm"}>{small ? "Dashboard" : "Open my dashboard"}</Link>;
  return small ? <div className="flex gap-3"><Link href="/login" className="btn btn-ghost btn-small">Log in</Link><Link href="/signup" className="btn btn-warm btn-small max-sm:!hidden">Join free</Link></div>
    : <div className="flex flex-wrap gap-3"><Link href="/signup" className="btn btn-warm">Create free account</Link><a href="#classes" className="btn btn-ghost">Look around first</a></div>;
}
const chip = (on: boolean) => `min-h-11 shrink-0 rounded-full border-[1.5px] px-4 font-bold ${on ? "border-ink bg-ink text-white" : "border-[#8590ae] bg-white text-text hover:border-ink"}`;
const TERMS = [...new Set(catalog.map(s => s.semester))].sort((a, b) => a - b);
function SubjectShelf() {
  const { user } = useSession(), [term, setTerm] = useState(1);
  useEffect(() => { if (user && user.role !== "teacher" && TERMS.includes(user.semester)) setTerm(user.semester); }, [user]);
  return <><div role="group" aria-label="Semester" className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] sm:flex-wrap">{TERMS.map(n => <button key={n} aria-pressed={term === n} onClick={() => setTerm(n)} className={chip(term === n)}>{n > 8 ? "Extra skills" : `Semester ${n}`}</button>)}</div>
    <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{catalog.filter(s => s.semester === term).map(s => <li key={s.id}><SubjectCard id={s.id} name={s.name} topics={s.topics} /></li>)}</ul></>;
}
type Level = "school" | "college" | "university";
/** The front door: school, college or university, then the board, then the class. `books` says how many textbooks each class has. */
export function ClassChooser({ books }: { books: Record<string, number> }) {
  const { track, user } = useSession(), [level, setLevel] = useState<Level>("school"), [family, setFamily] = useState<Family>("sindh");
  useEffect(() => { const t = readTrack(track); if (t) { setFamily(t.family); setLevel(t.grade > 10 ? "college" : "school"); } else if (user) setLevel("university"); }, [track, user]);
  const all = [...new Set([...Object.keys(TRACKS), ...Object.keys(books)])].map(readTrack).filter(t => t?.family === family && (level === "college") === t.grade > 10).map(t => t!.grade).sort((a, b) => a - b), big = all.filter(g => TRACKS[`${family}-${g}`]), little = all.filter(g => !TRACKS[`${family}-${g}`]);
  return <div className="mt-8"><div role="tablist" aria-label="Where you study" className="grid max-w-xl grid-cols-3 rounded-2xl bg-[#e6ebfd] p-1.5">{(["school", "college", "university"] as const).map(l => <button key={l} role="tab" aria-selected={level === l} onClick={() => setLevel(l)} className={`min-h-12 rounded-xl font-head text-lg font-bold capitalize ${level === l ? "bg-ink text-white" : "text-ink-deep hover:bg-white/70"}`}>{l}</button>)}</div>
    <div className="mt-6">{level === "university" ? <SubjectShelf /> : <>
      <div role="group" aria-label="Board" className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] sm:flex-wrap">{FAMILY_IDS.map(f => <button key={f} aria-pressed={family === f} onClick={() => setFamily(f)} className={chip(family === f)}>{FAMILIES[f].name}</button>)}</div>
      <ul className="mt-5 grid gap-5 md:grid-cols-2">{big.map(g => { const t = `${family}-${g}`, keys = TRACKS[t]; return <li key={g}><Link href={"/classes/" + t} className="group sheet flex h-full flex-col p-6 transition-shadow hover:shadow-[0_10px_30px_-12px_rgb(12_21_51/.35)] sm:p-7"><span className="flex items-center justify-between gap-4"><strong className="font-head text-3xl font-extrabold text-ink-deep group-hover:text-ink">{className(family, g)}</strong><ArrowRight aria-hidden size={26} className="text-ink" /></span>
        <span className="mt-3 text-lg">{keys.map(([k]) => KEY_NAMES[k]).join(", ")}</span><span className="mt-auto pt-4 text-soft">{plural(keys.reduce((a, [, n]) => a + n, 0), "chapter")}{books[t] ? `, ${plural(books[t], "official book")}` : ""}</span></Link></li>; })}</ul>
      {little.length > 0 && <><h3 className="mt-8">Official books for the younger classes</h3><ul className="mt-3 flex flex-wrap gap-2">{little.map(g => <li key={g}><Link href={`/classes/${family}-${g}`} className="flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-[#8590ae] bg-white px-4 font-bold hover:border-ink hover:text-ink">{className(family, g)}<span className="font-normal text-soft">{plural(books[`${family}-${g}`], "book")}</span></Link></li>)}</ul></>}</>}</div></div>;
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
