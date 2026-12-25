"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import catalog from "@/data/catalog.json";
import { useSession } from "@/lib/session";
import { SubjectCard } from "./SubjectCard";

export function LandingActions({ small }: { small?: boolean }) {
  const { user } = useSession();
  if (user) return <Link href="/dashboard" className={small ? "btn btn-ghost btn-small" : "btn btn-warm"}>{small ? "Dashboard" : "Open my dashboard"}</Link>;
  return small ? <div className="flex gap-3"><Link href="/login" className="btn btn-ghost btn-small">Log in</Link><Link href="/signup" className="btn btn-warm btn-small max-sm:!hidden">Join free</Link></div>
    : <div className="flex flex-wrap gap-3"><Link href="/signup" className="btn btn-warm">Create free account</Link><Link href="/subjects" className="btn btn-ghost">Look around first</Link></div>;
}
const TERMS = [...new Set(catalog.map(s => s.semester))].sort((a, b) => a - b);
export function SubjectShelf() {
  const { user } = useSession(), [term, setTerm] = useState(1);
  useEffect(() => { if (user && user.role !== "teacher" && TERMS.includes(user.semester)) setTerm(user.semester); }, [user]);
  return <><div role="group" aria-label="Semester" className="mt-7 flex gap-2 overflow-x-auto pb-2">{TERMS.map(n => <button key={n} aria-pressed={term === n} onClick={() => setTerm(n)} className={`min-h-11 shrink-0 rounded-full border-[1.5px] px-4 font-bold ${term === n ? "border-ink bg-ink text-white" : "border-[#8590ae] bg-white text-text hover:border-ink"}`}>{n > 8 ? "Extra skills" : `Semester ${n}`}</button>)}</div>
    <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{catalog.filter(s => s.semester === term).map(s => <li key={s.id}><SubjectCard id={s.id} name={s.name} topics={s.topics} /></li>)}</ul></>;
}
const OPTIONS = ["Mutual exclusion", "Hold and wait", "Preemption", "Circular wait"], ANSWER = 2;
export function SampleQuestion() {
  const [pick, setPick] = useState<number | null>(null);
  return <div className="sheet p-5 shadow-[0_24px_60px_-30px_rgb(12_21_51/.45)] sm:p-8"><p className="mb-2 text-soft">Try one from Operating Systems</p><p id="sample" className="font-head text-xl font-bold text-ink-deep">Which of these is not a condition for deadlock?</p>
    <div role="group" aria-labelledby="sample" className="mt-4 grid gap-2">{OPTIONS.map((o, i) => <button key={o} aria-pressed={pick === i} onClick={() => setPick(i)} className={`rounded-xl border-[1.5px] px-4 py-3 text-left font-bold ${pick === i ? i === ANSWER ? "border-good bg-[#e3f5ee]" : "border-margin bg-[#fdeaf0]" : "border-[#c3cbe0] hover:border-ink"}`}>{"ABCD"[i]}. {o}</button>)}</div>
    <p aria-live="polite" className="mt-4 min-h-[4.5rem]">{pick === null ? "Choose an answer." : pick === ANSWER ? <><strong className="text-good">Correct.</strong> Deadlock needs “no preemption”. If the system can take a resource back, the deadlock breaks.</> : <><strong className="text-margin">Not this one.</strong> {OPTIONS[pick]} is one of the four conditions that must all be true for a deadlock. <Link href="/topics/os.deadlocks" className="link">Read deadlocks</Link></>}</p></div>;
}
