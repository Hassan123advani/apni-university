"use client";
import Link from "next/link";
import { useState } from "react";
import { useSession } from "@/lib/session";

export function LandingActions({ small, dark }: { small?: boolean; dark?: boolean }) {
  const { user } = useSession(), s = small ? " btn-small" : "", main = dark ? "btn !border-marker !bg-marker !text-ink-deep hover:!bg-[#fff09a]" : "btn" + s;
  if (user) return <Link href="/dashboard" className={main}>Open my dashboard</Link>;
  return <div className="flex flex-wrap gap-3">{small ? <Link href="/login" className={"btn btn-line" + s}>Log in</Link> : null}<Link href="/signup" className={main + (small ? " !hidden sm:!inline-flex" : "")}>Create free account</Link>{!small && !dark && <Link href="/subjects" className="btn btn-line">Look around first</Link>}</div>;
}
const OPTIONS = ["Mutual exclusion", "Hold and wait", "Preemption", "Circular wait"], ANSWER = 2;
export function SampleQuestion() {
  const [pick, setPick] = useState<number | null>(null);
  return <div className="border-2 border-ink bg-white p-5 sm:p-7"><p id="sample" className="text-xl font-bold">Which of these is not a condition for deadlock?</p>
    <div role="group" aria-labelledby="sample" className="mt-4 grid gap-2">{OPTIONS.map((o, i) => <button key={o} aria-pressed={pick === i} onClick={() => setPick(i)} className={`rounded border-[1.5px] px-4 py-3 text-left font-bold ${pick === i ? i === ANSWER ? "border-right bg-[#e4f4ec]" : "border-margin bg-[#fdeaf0]" : "border-[#7584ad] hover:border-ink"}`}>{"ABCD"[i]}. {o}</button>)}</div>
    <p aria-live="polite" className="mt-4 min-h-[4.5rem]">{pick === null ? "Choose an answer." : pick === ANSWER ? <><strong className="text-right">Correct.</strong> Deadlock needs “no preemption”. If the system can take a resource back, the deadlock breaks.</> : <><strong className="text-margin">Not this one.</strong> {OPTIONS[pick]} is one of the four conditions that must all be true for a deadlock. <Link href="/topics/os.deadlocks" className="link">Read deadlocks</Link></>}</p></div>;
}
